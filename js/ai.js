import * as THREE from 'three';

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
  if (!botGeoCache) {
    botGeoCache = {
      torso: new THREE.BoxGeometry(0.72, 0.78, 0.4),
      head: new THREE.BoxGeometry(0.34, 0.34, 0.34),
      visor: new THREE.BoxGeometry(0.3, 0.07, 0.05),
      legs: new THREE.BoxGeometry(0.5, 0.72, 0.32),
      arm: new THREE.BoxGeometry(0.16, 0.62, 0.18),
      gun: new THREE.BoxGeometry(0.1, 0.13, 0.52),
    };
  }
  return botGeoCache;
}

export class Bot {
  constructor(id, name, diff, scene) {
    this.id = id;
    this.name = name;
    this.diff = diff;
    this.maxHp = diff.health;
    this.hp = this.maxHp;

    this.pos = new THREE.Vector3();
    this.yaw = 0;
    this.dead = true;
    this.respawnTimer = 0;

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
    this.moving = false;
    this.firedRecently = 0;

    this._buildMesh(scene);
  }

  _buildMesh(scene) {
    const g = getGeo();
    const group = new THREE.Group();

    const armorMat = new THREE.MeshStandardMaterial({
      color: 0x2b303c, roughness: 0.65, metalness: 0.25,
      emissive: 0x000000, emissiveIntensity: 0.0,
    });
    const vestMat = new THREE.MeshStandardMaterial({ color: 0x3d4658, roughness: 0.7, metalness: 0.2 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x14171e, roughness: 0.8, metalness: 0.15 });
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0xff4757, emissive: 0xff2a3c, emissiveIntensity: 1.5, roughness: 0.3,
    });
    this.mats = { armorMat, vestMat, darkMat, visorMat };

    const add = (geo, mat, x, y, z, part) => {
      const m = new THREE.Mesh(geo, mat);
      m.position.set(x, y, z);
      m.userData.botId = this.id;
      m.userData.part = part;
      group.add(m);
      return m;
    };

    add(g.legs, darkMat, 0, 0.4, 0, 'body');
    add(g.torso, armorMat, 0, 1.18, 0, 'body');
    // chest vest strip
    const vestGeo = new THREE.BoxGeometry(0.5, 0.4, 0.06);
    add(vestGeo, vestMat, 0, 1.25, 0.21, 'body');
    add(g.head, armorMat, 0, 1.76, 0, 'head');
    add(g.visor, visorMat, 0, 1.79, 0.18, 'head');
    // shoulder band
    const band = new THREE.BoxGeometry(0.76, 0.07, 0.42);
    add(band, vestMat, 0, 1.42, 0, 'body');
    // arms + gun
    add(g.arm, armorMat, -0.45, 1.14, 0.06, 'body');
    add(g.arm, armorMat, 0.45, 1.14, 0.1, 'body');
    add(g.gun, darkMat, 0.3, 1.12, 0.36, 'body');
    add(g.gun, darkMat, 0.3, 1.13, -0.02, 'body');

    group.visible = false;
    group.userData.botId = this.id;
    scene.add(group);
    this.mesh = group;
    this.scene = scene;
  }

  spawn(pos) {
    this.pos.copy(pos);
    this.pos.y = 0;
    this.hp = this.maxHp;
    this.dead = false;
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
    this.walkPhase = Math.random() * 6;
    this.firedRecently = 0;
    this.respawnTimer = 0;
    this.mesh.visible = true;
    this.mesh.rotation.set(0, this.yaw, 0);
    this.mesh.position.set(this.pos.x, 0, this.pos.z);
    this.mats.armorMat.emissive.setHex(0x000000);
    this.mats.armorMat.emissiveIntensity = 0;
  }

  die() {
    if (this.dead) return;
    this.dead = true;
    this.respawnTimer = 3;
    this.mesh.visible = false;
    this.path = [];
    this.coverTarget = null;
  }

  /** Returns true when the bot died from this hit. */
  takeDamage(amount, fromPos) {
    if (this.dead) return false;
    this.hp -= amount;
    this.hitFlash = 0.14;
    this.reactTimer = Math.min(this.reactTimer, 0.05);
    if (fromPos) {
      // face the shooter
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
   * @param {Game} game  exposes player, world, nav, hasLOS(), moveBot(), raycastWorld(),
   *                     damagePlayer(), findCover(), onBotShot()...
   */
  update(dt, game) {
    if (this.dead) {
      this.respawnTimer -= dt;
      return;
    }

    const player = game.player;
    const nav = game.world.nav;

    if (this.hitFlash > 0) {
      this.hitFlash -= dt;
      const k = Math.max(0, this.hitFlash / 0.14);
      this.mats.armorMat.emissive.setHex(0xff3030);
      this.mats.armorMat.emissiveIntensity = k * 1.4;
    } else if (this.mats.armorMat.emissiveIntensity !== 0) {
      this.mats.armorMat.emissive.setHex(0x000000);
      this.mats.armorMat.emissiveIntensity = 0;
    }
    if (this.firedRecently > 0) this.firedRecently -= dt;

    // ---- perception ----
    _eye.set(this.pos.x, EYE_Y, this.pos.z);
    const pEyeY = player.crouching ? 1.05 : 1.45;
    _target.set(player.pos.x, player.pos.y + pEyeY, player.pos.z);
    const dx = player.pos.x - this.pos.x;
    const dz = player.pos.z - this.pos.z;
    const dist = Math.hypot(dx, dz) || 0.001;

    this.losTimer -= dt;
    if (this.losTimer <= 0) {
      this.losTimer = 0.11 + Math.random() * 0.06;
      this.los = player.alive && dist < 70 && game.hasLOS(_eye, _target);
    }
    if (!player.alive) this.los = false;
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
      // seek cover, then hold
      this.state = 'cover';
      this.coverTimer -= dt;
      if (this.coverTimer <= 0 || !this.coverTarget) {
        this.coverTimer = 1.4 + Math.random() * 0.4;
        const cover = game.findCover(this.pos, player.pos);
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
      // strafe perpendicular to the player
      moveX += -nz * this.strafeDir;
      moveZ += nx * this.strafeDir;
      // keep a preferred range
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
        this.path = nav.findPath(this.pos, player.pos);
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
        // stuck: try sliding sideways, and repath soon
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
    let diff = targetYaw - this.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.yaw += diff * Math.min(1, 9 * dt);

    // ---- mesh sync ----
    const bob = this.moving ? Math.abs(Math.sin(this.walkPhase)) * 0.045 : 0;
    this.mesh.position.set(this.pos.x, bob, this.pos.z);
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

    _dir.copy(target).sub(eye).normalize();
    const spreadBase = (1 - this.diff.accuracy) * (sniper ? 0.07 : 0.16);
    _dir.x += (Math.random() * 2 - 1) * spreadBase;
    _dir.y += (Math.random() * 2 - 1) * spreadBase * 0.55;
    _dir.z += (Math.random() * 2 - 1) * spreadBase;
    _dir.normalize();

    const maxDist = sniper ? 150 : 70;
    const wallDist = game.raycastWorld(eye, _dir, maxDist);

    // closest approach from the shot ray to the player's chest point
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
      game.damagePlayer(dmg, this.pos, this.name);
    }
  }

  dispose() {
    if (this.scene) this.scene.remove(this.mesh);
    Object.values(this.mats).forEach((m) => m.dispose());
  }
}

export { BOT_RADIUS };
