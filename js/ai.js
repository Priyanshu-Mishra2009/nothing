import * as THREE from 'three';
import { getCamoTexture } from './textures.js';

export const DIFFICULTIES = {
  rookie: {
    id: 'rookie', label: 'Rookie', desc: 'Slow reactions, loose aim, light damage.',
    accuracy: 0.4, reaction: 0.55, damage: 7, speed: 2.8, fireRate: 2.1, health: 80, preferRange: 15,
  },
  veteran: {
    id: 'veteran', label: 'Veteran', desc: 'Steady aim, strafes and uses cover.',
    accuracy: 0.57, reaction: 0.32, damage: 10, speed: 3.4, fireRate: 2.8, health: 100, preferRange: 13,
  },
  nightmare: {
    id: 'nightmare', label: 'Nightmare', desc: 'Fast, precise and relentless.',
    accuracy: 0.74, reaction: 0.18, damage: 14, speed: 4.05, fireRate: 3.5, health: 125, preferRange: 11,
  },
};

export const BOT_NAMES = [
  'VIPER', 'GHOST', 'RAVEN', 'ONYX', 'HAVOC', 'NOVA',
  'RAZOR', 'ECHO', 'RIFT', 'BLAZE', 'TALON', 'SPECTRE',
];

const BOT_RADIUS = 0.45;
const EYE_Y = 1.55;

const _eye = new THREE.Vector3();
const _target = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _tmp = new THREE.Vector3();

let botGeoCache = null;
function getGeo() {
  if (botGeoCache) return botGeoCache;
  const thigh = new THREE.BoxGeometry(0.19, 0.42, 0.21);
  const shin = new THREE.BoxGeometry(0.16, 0.42, 0.18);
  const boot = new THREE.BoxGeometry(0.18, 0.12, 0.3);
  const pelvis = new THREE.BoxGeometry(0.48, 0.26, 0.3);
  const torso = new THREE.BoxGeometry(0.6, 0.6, 0.36);
  const vest = new THREE.BoxGeometry(0.66, 0.44, 0.44);
  const pouch = new THREE.BoxGeometry(0.15, 0.16, 0.1);
  const pack = new THREE.BoxGeometry(0.42, 0.44, 0.22);
  const shoulder = new THREE.BoxGeometry(0.2, 0.12, 0.26);
  const head = new THREE.BoxGeometry(0.27, 0.27, 0.27);
  const visor = new THREE.BoxGeometry(0.24, 0.075, 0.05);
  const upperArm = new THREE.BoxGeometry(0.15, 0.34, 0.16);
  const foreArm = new THREE.BoxGeometry(0.13, 0.32, 0.14);
  const glove = new THREE.BoxGeometry(0.14, 0.14, 0.15);
  const gunBody = new THREE.BoxGeometry(0.075, 0.11, 0.55);
  const gunStock = new THREE.BoxGeometry(0.06, 0.13, 0.22);
  const gunBarrel = new THREE.BoxGeometry(0.03, 0.03, 0.3);
  const gunGuard = new THREE.BoxGeometry(0.06, 0.07, 0.2);
  const gunMag = new THREE.BoxGeometry(0.05, 0.17, 0.08);
  const gunOptic = new THREE.BoxGeometry(0.04, 0.05, 0.09);
  // low-poly helmet dome
  const helmet = new THREE.SphereGeometry(0.19, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.62);
  const helmetRim = new THREE.CylinderGeometry(0.195, 0.205, 0.045, 12);
  botGeoCache = {
    thigh, shin, boot, pelvis, torso, vest, pouch, pack, shoulder, head, visor,
    upperArm, foreArm, glove, gunBody, gunStock, gunBarrel, gunGuard, gunMag, gunOptic,
    helmet, helmetRim,
  };
  return botGeoCache;
}

export class Bot {
  constructor(id, name, diff, scene, team = 1) {
    this.id = id;
    this.name = name;
    this.diff = diff;
    this.team = team;
    this.maxHp = diff.health;
    this.hp = this.maxHp;

    this.pos = new THREE.Vector3();
    this.yaw = 0;
    this.dead = true;
    this.respawnTimer = 0;
    this.dying = false;
    this.deathT = 0;
    this.fallDir = 1;

    // behaviour
    this.state = 'roam';
    this.path = [];
    this.pathIdx = 0;
    this.repathTimer = 0;
    this.los = false;
    this.prevLos = false;
    this.losTimer = 0;
    this.reactTimer = 0;
    this.fireTimer = 0;
    this.reloadTimer = 0;
    this.ammo = 30;
    this.magSize = 30;
    this.sniper = false;

    this.strafeDir = 1;
    this.strafeTimer = 0;
    this.coverTarget = null;
    this.coverTimer = 0;
    this.walkPhase = 0;
    this.hitFlash = 0;
    this.flinch = 0;
    this.moving = false;
    this.firedRecently = 0;

    this._buildMesh(scene);
  }

  _buildMesh(scene) {
    const g = getGeo();
    const group = new THREE.Group();

    const camoMap = getCamoTexture();
    const armorMat = new THREE.MeshStandardMaterial({
      color: 0x9a9a8a, map: camoMap, roughness: 0.88, metalness: 0.05,
      emissive: 0x000000, emissiveIntensity: 0.0,
    });
    const vestMat = new THREE.MeshStandardMaterial({
      color: this.team === 0 ? 0x2f3a52 : 0x2f3529, roughness: 0.86, metalness: 0.1,
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.82, metalness: 0.12 });
    const helmetMat = new THREE.MeshStandardMaterial({ color: 0x343a2c, roughness: 0.8, metalness: 0.15 });
    const visorMat = new THREE.MeshStandardMaterial({
      color: this.team === 0 ? 0x3fa4ff : 0xff4757,
      emissive: this.team === 0 ? 0x2a6cff : 0xff2a3c,
      emissiveIntensity: 1.8, roughness: 0.3,
    });
    const gunMat = new THREE.MeshStandardMaterial({ color: 0x15181d, roughness: 0.5, metalness: 0.65 });
    this.mats = { armorMat, vestMat, darkMat, helmetMat, visorMat, gunMat };

    const add = (parent, geo, mat, x, y, z, part) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      if (part) m.userData.part = part;
      m.castShadow = true;
      parent.add(m);
      return m;
    };

    // ---- body rig (root at feet, forward = +z) ----
    const body = new THREE.Group();
    group.add(body);

    // legs (pivot groups at hips)
    const legL = new THREE.Group();
    legL.position.set(-0.16, 0.92, 0);
    body.add(legL);
    add(legL, g.thigh, armorMat, 0, -0.21, 0);
    const shinL = new THREE.Group();
    shinL.position.set(0, -0.42, 0);
    legL.add(shinL);
    add(shinL, g.shin, armorMat, 0, -0.21, 0);
    add(shinL, g.boot, darkMat, 0, -0.46, 0.05);

    const legR = new THREE.Group();
    legR.position.set(0.16, 0.92, 0);
    body.add(legR);
    add(legR, g.thigh, armorMat, 0, -0.21, 0);
    const shinR = new THREE.Group();
    shinR.position.set(0, -0.42, 0);
    legR.add(shinR);
    add(shinR, g.shin, armorMat, 0, -0.21, 0);
    add(shinR, g.boot, darkMat, 0, -0.46, 0.05);

    // pelvis + belt
    add(body, g.pelvis, armorMat, 0, 0.98, 0);
    add(body, g.vest, darkMat, 0, 1.05, 0).scale.set(1.04, 0.28, 0.82);

    // torso group (for hit flinch lean)
    const torso = new THREE.Group();
    torso.position.set(0, 1.06, 0);
    body.add(torso);

    add(torso, g.torso, armorMat, 0, 0.3, 0);
    add(torso, g.vest, vestMat, 0, 0.32, 0);
    // chest pouches
    add(torso, g.pouch, darkMat, -0.2, 0.26, 0.24);
    add(torso, g.pouch, darkMat, 0, 0.26, 0.24);
    add(torso, g.pouch, darkMat, 0.2, 0.26, 0.24);
    // backpack
    add(torso, g.pack, darkMat, 0, 0.34, -0.29);
    // shoulder pads
    add(torso, g.shoulder, vestMat, -0.37, 0.53, 0);
    add(torso, g.shoulder, vestMat, 0.37, 0.53, 0);

    // head (all parts marked 'head' for headshots)
    const head = new THREE.Group();
    head.position.set(0, 0.68, 0);
    torso.add(head);
    add(head, g.head, darkMat, 0, 0.02, 0, 'head');
    add(head, g.helmet, helmetMat, 0, 0.075, 0, 'head');
    add(head, g.helmetRim, helmetMat, 0, 0.035, 0, 'head');
    add(head, g.visor, visorMat, 0, 0.02, 0.145, 'head');

    // arms
    const armL = new THREE.Group();
    armL.position.set(-0.39, 0.49, 0.02);
    torso.add(armL);
    add(armL, g.upperArm, armorMat, 0, -0.17, 0);
    const foreL = new THREE.Group();
    foreL.position.set(0, -0.34, 0);
    armL.add(foreL);
    add(foreL, g.foreArm, armorMat, 0, -0.16, 0);
    add(foreL, g.glove, darkMat, 0, -0.35, 0);

    const armR = new THREE.Group();
    armR.position.set(0.39, 0.49, 0.02);
    torso.add(armR);
    add(armR, g.upperArm, armorMat, 0, -0.17, 0);
    const foreR = new THREE.Group();
    foreR.position.set(0, -0.34, 0);
    armR.add(foreR);
    add(foreR, g.foreArm, armorMat, 0, -0.16, 0);
    add(foreR, g.glove, darkMat, 0, -0.35, 0);

    // rifle held across the chest
    const gunG = new THREE.Group();
    gunG.position.set(0.18, 0.24, 0.34);
    torso.add(gunG);
    add(gunG, g.gunBody, gunMat, 0, 0, 0);
    add(gunG, g.gunStock, gunMat, 0, -0.01, -0.34);
    add(gunG, g.gunBarrel, gunMat, 0, 0.01, 0.42);
    add(gunG, g.gunGuard, darkMat, 0, -0.01, 0.24);
    add(gunG, g.gunMag, darkMat, 0, -0.13, 0.03);
    add(gunG, g.gunOptic, darkMat, 0, 0.085, 0.02);

    group.traverse((o) => {
      if (o.isMesh) {
        o.userData.botId = this.id;
        if (!o.userData.part) o.userData.part = 'body';
        o.castShadow = true;
      }
    });

    this.rig = { body, torso, head, legL, legR, shinL, shinR, armL, armR, foreL, foreR, gunG };
    this._resetPose();

    group.visible = false;
    group.userData.botId = this.id;
    scene.add(group);
    this.mesh = group;
    this.scene = scene;
  }

  _resetPose() {
    const r = this.rig;
    r.body.position.set(0, 0, 0);
    r.body.rotation.set(0, 0, 0);
    r.torso.rotation.set(0, 0, 0);
    r.head.rotation.set(0, 0, 0);
    r.legL.rotation.set(0, 0, 0);
    r.legR.rotation.set(0, 0, 0);
    r.shinL.rotation.set(0, 0, 0);
    r.shinR.rotation.set(0, 0, 0);
    r.armL.rotation.set(-0.9, 0, 0.22);
    r.armR.rotation.set(-0.8, 0, -0.22);
    r.foreL.rotation.set(-0.85, 0, 0);
    r.foreR.rotation.set(-0.9, 0, 0);
    r.gunG.position.set(0.18, 0.24, 0.34);
  }

  spawn(pos) {
    this.pos.copy(pos);
    this.pos.y = 0;
    this.hp = this.maxHp;
    this.dead = false;
    this.dying = false;
    this.deathT = 0;
    this.state = 'roam';
    this.path = [];
    this.pathIdx = 0;
    this.repathTimer = 0;
    this.los = false;
    this.prevLos = false;
    this.losTimer = 0;
    this.reactTimer = this.diff.reaction;
    this.fireTimer = 0.4 + Math.random() * 0.6;
    this.reloadTimer = 0;
    this.ammo = this.magSize;
    this.coverTarget = null;
    this.coverTimer = 0;
    this.strafeTimer = 0;
    this.strafeDir = Math.random() < 0.5 ? 1 : -1;
    this.hitFlash = 0;
    this.flinch = 0;
    this.walkPhase = Math.random() * 6;
    this.firedRecently = 0;
    this.respawnTimer = 0;
    this._resetPose();
    this.rig.gunG.scale.z = this.sniper ? 1.35 : 1;
    this.mesh.visible = true;
    this.mesh.rotation.set(0, this.yaw, 0);
    this.mesh.position.set(this.pos.x, 0, this.pos.z);
    this.mats.armorMat.emissive.setHex(0x000000);
    this.mats.armorMat.emissiveIntensity = 0;
  }

  die() {
    if (this.dead) return;
    this.dead = true;
    this.dying = true;
    this.deathT = 0;
    this.fallDir = Math.random() < 0.5 ? 1 : -1;
    this.respawnTimer = 3.2;
    this.path = [];
    this.coverTarget = null;
  }

  _updateDeath(dt) {
    if (!this.dying) return;
    this.deathT += dt;
    const k = Math.min(1, this.deathT / 0.62);
    const e = 1 - Math.pow(1 - k, 2);
    const r = this.rig;
    // collapse backward/forward around the feet
    this.mesh.rotation.x = this.fallDir * e * 1.42;
    this.mesh.rotation.z = (1 - e) * 0.12 * this.fallDir;
    this.mesh.position.set(this.pos.x, 0.1 * e, this.pos.z);
    // limbs go slack
    r.legL.rotation.x = -0.35 * e;
    r.legR.rotation.x = 0.25 * e;
    r.armL.rotation.z = 0.22 + 1.15 * e;
    r.armR.rotation.z = -0.22 - 1.0 * e;
    r.armL.rotation.x = -0.9 + 0.5 * e;
    r.armR.rotation.x = -0.8 + 0.4 * e;
    r.head.rotation.x = 0.35 * e;
    r.torso.rotation.x = 0.15 * e;
    // sink into the ground and disappear just before respawn
    if (this.deathT > 1.9) {
      const sink = this.deathT - 1.9;
      this.mesh.position.y = 0.1 * e - sink * 0.45;
      if (sink > 0.55) this.mesh.visible = false;
    }
  }

  /** Returns true when the bot died from this hit. */
  takeDamage(amount, fromPos) {
    if (this.dead) return false;
    this.hp -= amount;
    this.hitFlash = 0.14;
    this.flinch = Math.min(0.26, this.flinch + 0.14 + amount * 0.001);
    this.reactTimer = Math.min(this.reactTimer, 0.05);
    if (fromPos) {
      const dx = fromPos.x - this.pos.x;
      const dz = fromPos.z - this.pos.z;
      if (dx * dx + dz * dz > 0.01) this.yaw = Math.atan2(dx, dz);
    }
    if (this.hp <= 0) {
      this.hp = 0;
      this.die();
      return true;
    }
    return false;
  }

  /**
   * @param {number} dt
   * @param {Game} game
   */
  update(dt, game) {
    if (this.dead) {
      this.respawnTimer -= dt;
      this._updateDeath(dt);
      return;
    }

    const player = game.player;
    const nav = game.world.nav;

    // ---- choose a target based on team ----
    let targetPos = null;
    let targetEyeY = 1.45;
    let targetAlive = false;
    let targetBot = null;
    let targetIsPlayer = false;
    if (this.team === 0) {
      // friendly: nearest enemy bot
      let bestD = Infinity;
      for (const b of game.bots) {
        if (b === this || b.dead || b.team === this.team) continue;
        const d = Math.hypot(b.pos.x - this.pos.x, b.pos.z - this.pos.z);
        if (d < bestD) { bestD = d; targetBot = b; }
      }
      if (targetBot) { targetPos = targetBot.pos; targetEyeY = EYE_Y; targetAlive = !targetBot.dead; }
    } else {
      // enemy: nearest player or friendly bot
      let bestD = Infinity;
      if (player.alive) {
        const d = Math.hypot(player.pos.x - this.pos.x, player.pos.z - this.pos.z);
        bestD = d; targetIsPlayer = true; targetPos = player.pos; targetEyeY = player.crouching ? 1.05 : 1.45; targetAlive = true;
      }
      for (const b of game.bots) {
        if (b.dead || b.team !== 0) continue;
        const d = Math.hypot(b.pos.x - this.pos.x, b.pos.z - this.pos.z);
        if (d < bestD) { bestD = d; targetIsPlayer = false; targetBot = b; targetPos = b.pos; targetEyeY = EYE_Y; targetAlive = true; }
      }
      if (!targetPos && player.alive) { targetIsPlayer = true; targetPos = player.pos; targetEyeY = player.crouching ? 1.05 : 1.45; targetAlive = true; }
    }
    if (!targetPos) { targetPos = player.pos; targetEyeY = 1.45; targetAlive = player.alive; }
    this.currentTargetBot = targetBot;
    this.currentTargetIsPlayer = targetIsPlayer;

    if (this.hitFlash > 0) {
      this.hitFlash -= dt;
      const k = Math.max(0, this.hitFlash / 0.14);
      this.mats.armorMat.emissive.setHex(0xff3030);
      this.mats.armorMat.emissiveIntensity = k * 1.6;
    } else if (this.mats.armorMat.emissiveIntensity !== 0) {
      this.mats.armorMat.emissive.setHex(0x000000);
      this.mats.armorMat.emissiveIntensity = 0;
    }
    if (this.flinch > 0) this.flinch = Math.max(0, this.flinch - dt);
    if (this.firedRecently > 0) this.firedRecently -= dt;

    // ---- perception ----
    _eye.set(this.pos.x, EYE_Y, this.pos.z);
    _target.set(targetPos.x, targetPos.y + targetEyeY, targetPos.z);
    const dx = targetPos.x - this.pos.x;
    const dz = targetPos.z - this.pos.z;
    const dist = Math.hypot(dx, dz) || 0.001;

    this.losTimer -= dt;
    if (this.losTimer <= 0) {
      this.losTimer = 0.11 + Math.random() * 0.06;
      this.los = targetAlive && dist < 70 && game.hasLOS(_eye, _target);
    }
    if (!targetAlive) this.los = false;
    if (this.los && !this.prevLos) this.reactTimer = this.diff.reaction;
    this.prevLos = this.los;
    this.reactTimer = Math.max(0, this.reactTimer - dt);

    // ---- weapon timers ----
    this.fireTimer -= dt;
    if (this.reloadTimer > 0) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) this.ammo = this.magSize;
    }
    if (this.ammo <= 0 && this.reloadTimer <= 0) {
      this.reloadTimer = this.sniper ? 2.8 : 1.9 + Math.random() * 0.4;
    }

    if (this.los && this.reactTimer <= 0 && this.fireTimer <= 0 && this.reloadTimer <= 0 && dist < 55) {
      this._shoot(game, _eye, _target, dist, dx, dz);
    }

    // ---- movement decisions ----
    let moveX = 0;
    let moveZ = 0;
    let speed = this.diff.speed;
    const hurt = this.hp < this.maxHp * 0.32 || this.reloadTimer > 0;

    if (hurt && !this.sniper) {
      this.state = 'cover';
      this.coverTimer -= dt;
      if (this.coverTimer <= 0 || !this.coverTarget) {
        this.coverTimer = 1.4 + Math.random() * 0.4;
        const threat = targetPos || player.pos;
        const cover = game.findCover(this.pos, threat);
        this.coverTarget = cover;
        this.path = cover ? nav.findPath(this.pos, cover) : [];
        this.pathIdx = 0;
      }
      const wp = this._nextWaypoint();
      if (wp) {
        moveX = wp.x - this.pos.x;
        moveZ = wp.z - this.pos.z;
        speed *= 1.1;
      } else if (this.los) {
        this.coverTarget = null;
        this.coverTimer = 0;
      }
    } else if (this.los) {
      this.state = 'combat';
      this.strafeTimer -= dt;
      if (this.strafeTimer <= 0) {
        this.strafeTimer = 0.45 + Math.random() * 0.85;
        this.strafeDir = Math.random() < 0.5 ? 1 : -1;
      }
      const nx = dx / dist;
      const nz = dz / dist;
      moveX += -nz * this.strafeDir;
      moveZ += nx * this.strafeDir;
      if (dist > this.diff.preferRange + 5) {
        moveX += nx * 0.9;
        moveZ += nz * 0.9;
      } else if (dist < 4.2) {
        moveX -= nx * 0.9;
        moveZ -= nz * 0.9;
      }
    } else {
      this.state = 'roam';
      this.repathTimer -= dt;
      if (this.repathTimer <= 0 || this.path.length === 0) {
        this.repathTimer = 0.7 + Math.random() * 0.5;
        const goal = this.team === 0 ? player.pos : (targetPos || player.pos);
        this.path = nav.findPath(this.pos, goal);
        this.pathIdx = 0;
      }
      const wp = this._nextWaypoint();
      if (wp) {
        moveX = wp.x - this.pos.x;
        moveZ = wp.z - this.pos.z;
      }
    }

    // ---- apply movement ----
    const mLen = Math.hypot(moveX, moveZ);
    this.moving = mLen > 0.05;
    if (this.moving) {
      moveX /= mLen;
      moveZ /= mLen;
      const step = speed * dt;
      const moved = game.moveBot(this, moveX * step, moveZ * step);
      this.walkPhase += speed * dt * 2.4;
      if (!moved) {
        if (!game.moveBot(this, -moveZ * step * this.strafeDir, moveX * step * this.strafeDir)) {
          this.strafeDir = -this.strafeDir;
          this.repathTimer = Math.min(this.repathTimer, 0.15);
          this.path = [];
          this.coverTarget = null;
        }
      }
    }

    // ---- facing ----
    let targetYaw = this.yaw;
    if (this.los || this.state === 'combat') {
      targetYaw = Math.atan2(dx, dz);
    } else if (this.moving) {
      targetYaw = Math.atan2(moveX, moveZ);
    }
    let diffYaw = targetYaw - this.yaw;
    while (diffYaw > Math.PI) diffYaw -= Math.PI * 2;
    while (diffYaw < -Math.PI) diffYaw += Math.PI * 2;
    this.yaw += diffYaw * Math.min(1, 9 * dt);

    // ---- mesh sync + procedural animation ----
    const r = this.rig;
    const bob = this.moving ? Math.abs(Math.sin(this.walkPhase)) * 0.045 : Math.sin(game.time * 1.8 + this.id) * 0.008;
    const swing = this.moving ? Math.sin(this.walkPhase) * 0.62 : 0;
    r.body.position.y = bob;
    r.legL.rotation.x = swing;
    r.legR.rotation.x = -swing;
    r.shinL.rotation.x = this.moving ? Math.max(0, -swing) * 0.7 : 0;
    r.shinR.rotation.x = this.moving ? Math.max(0, swing) * 0.7 : 0;
    r.armL.rotation.x = -0.9 + swing * 0.07;
    r.armR.rotation.x = -0.8 - swing * 0.07;
    // upright rifle while moving, shouldered when engaging
    const aim = this.los && this.reactTimer <= 0 ? 1 : 0;
    r.gunG.position.z = 0.34 + aim * 0.08;
    r.gunG.position.y = 0.24 + aim * 0.04;
    // hit flinch: torso/head jerk back
    const fl = this.flinch > 0 ? this.flinch / 0.26 : 0;
    r.torso.rotation.x = -0.38 * fl;
    r.torso.rotation.z = Math.sin(this.flinch * 60) * 0.14 * fl;
    r.head.rotation.x = -0.2 * fl;
    r.head.rotation.y = this.los ? Math.sin(game.time * 1.2 + this.id) * 0.08 : 0;

    this.mesh.position.set(this.pos.x, 0, this.pos.z);
    this.mesh.rotation.y = this.yaw;
  }

  _nextWaypoint() {
    while (this.pathIdx < this.path.length) {
      const wp = this.path[this.pathIdx];
      const d = Math.hypot(wp.x - this.pos.x, wp.z - this.pos.z);
      if (d < 0.75) {
        this.pathIdx++;
        continue;
      }
      return wp;
    }
    return null;
  }

  _shoot(game, eye, target, dist, dx, dz) {
    const sniper = this.sniper;
    this.fireTimer = (sniper ? 2.5 + Math.random() * 0.8 : (1 / this.diff.fireRate) * (0.85 + Math.random() * 0.35));
    this.ammo--;
    this.firedRecently = 1.6;
    // recoil kick on the rifle pose
    this.flinch = Math.min(0.26, this.flinch + (sniper ? 0.18 : 0.06));

    _dir.copy(target).sub(eye).normalize();
    const spreadBase = (1 - this.diff.accuracy) * (sniper ? 0.07 : 0.16);
    _dir.x += (Math.random() * 2 - 1) * spreadBase;
    _dir.y += (Math.random() * 2 - 1) * spreadBase * 0.55;
    _dir.z += (Math.random() * 2 - 1) * spreadBase;
    _dir.normalize();

    const maxDist = sniper ? 150 : 70;
    const wallDist = game.raycastWorld(eye, _dir, maxDist);

    _tmp.copy(target).sub(eye);
    const along = _tmp.dot(_dir);
    let hit = false;
    let endPoint = null;
    if (along > 0) {
      _tmp.copy(_dir).multiplyScalar(along).add(eye);
      const miss = _tmp.distanceTo(target);
      if (miss < 0.62 && along < wallDist) hit = true;
    }
    if (hit) {
      endPoint = target;
    } else {
      const d = Math.min(wallDist, maxDist);
      endPoint = _tmp.copy(_dir).multiplyScalar(d).add(eye);
    }

    game.audio.enemyShot(dist, sniper);
    game.tracer(eye, endPoint, sniper ? 0xffd257 : 0xff6b6b, sniper ? 0.09 : 0.055);

    if (hit) {
      const dmg = sniper ? this.diff.damage * 3.0 : this.diff.damage;
      if (this.currentTargetIsPlayer) game.damagePlayer(dmg, this.pos, this.name);
      else if (this.currentTargetBot) game.damageBot(this.currentTargetBot, dmg, this.pos, this.team);
    }
  }

  dispose() {
    if (this.scene) this.scene.remove(this.mesh);
    Object.values(this.mats).forEach((m) => m.dispose());
  }
}

export { BOT_RADIUS };
