/* THE SIEGE, the opening (the script's own): the ship on its pad, and the city starts to shake. A rumble, the view
   trembling more and more, the lights flickering, dust streaming from the dome, rock and sparks falling; then a ball
   of metal teeth comes in from the top, grinding down through the opening at the top of the dome against its lip,
   spitting rock, tips free and falls past the tower, smashing down through the catwalks to the floor; the dust hangs
   in the air, and the Sentinels pour in through the opening after it. (From the wall instead: the wall splits, and
   it chews its own hole through, which is where they come from.)
     makeDigger(THREE, scene, zion, {reduce, sparks, from, angle, y}) -> {play() -> Promise (when the way in is open),
                                                                    skip(), update(dt), shake, hole:{at, n}, ball, done, through}
   from: 'top' or 'wall'; angle: the side it comes from (toward the dock you're on); y: from the wall, how high up it
   breaks through (the world's metres; the dome's centre is the origin). */
export function makeDigger(
  THREE,
  scene,
  Z,
  { reduce = false, sparks = null, from = "top", angle = 0.85, y = 35 } = {},
) {
  const group = new THREE.Group();
  scene.add(group);
  const V = (x = 0, yy = 0, z = 0) => new THREE.Vector3(x, yy, z),
    tmp = V(),
    up = V(0, 1, 0);
  const top = from === "top",
    side = V(Math.cos(angle), 0, Math.sin(angle));
  const rw = Math.sqrt(Z.R * Z.R - y * y) - 0.5,
    at = top ? Z.top.clone() : V(Math.cos(angle) * rw, y, Math.sin(angle) * rw),
    n = top
      ? V(0, -1, 0)
      : at
          .clone()
          .setY(at.y * 0.4)
          .negate()
          .normalize();
  const hole = { at: at.clone().addScaledVector(n, top ? 6 : 2), n: n.clone() };
  const S = reduce ? 0.27 : 1; // (reduced motion: the same beats, much quicker, and nothing shakes)
  const T = {
    crack: 5 * S,
    chew: 7 * S,
    tip: 10.5 * S,
    land: 12.6 * S,
    end: 15 * S,
  };
  let t = -1,
    resolve = null,
    shake = 0,
    done = false,
    landed = false,
    through = false;

  /* ---------- dust: soft sheets of it falling from the dome ---------- */
  const puff = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 64;
    const x = c.getContext("2d"),
      g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, "rgba(255,255,255,.55)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    return new THREE.CanvasTexture(c);
  })();
  const ND = reduce ? 400 : 1000,
    dp = new Float32Array(ND * 3),
    dv = new Float32Array(ND * 3),
    dl = new Float32Array(ND);
  const dg = new THREE.BufferGeometry();
  dg.setAttribute("position", new THREE.BufferAttribute(dp, 3));
  dg.setDrawRange(0, 0);
  const dust = new THREE.Points(
    dg,
    new THREE.PointsMaterial({
      map: puff,
      color: 0x9a8c7c,
      size: 4,
      sizeAttenuation: true,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    }),
  );
  dust.frustumCulled = false;
  group.add(dust);
  let dn = 0;
  function dustAt(p, v, life = 9) {
    const i = dn++ % ND;
    dp.set([p.x, p.y, p.z], i * 3);
    dv.set([v.x, v.y, v.z], i * 3);
    dl[i] = life;
    dg.setDrawRange(0, Math.min(ND, dn));
  }
  const fromDome = () => {
    const a = Math.random() * Math.PI * 2,
      e = 0.35 + Math.random() * 0.9,
      r = Z.R * 0.97;
    return V(
      Math.cos(a) * Math.cos(e) * r,
      Math.sin(e) * r,
      Math.sin(a) * Math.cos(e) * r,
    );
  };

  /* ---------- rock: chunks falling, and the ones the teeth spit out ---------- */
  const NR = 90,
    rock = new THREE.InstancedMesh(
      new THREE.DodecahedronGeometry(1, 0),
      new THREE.MeshStandardMaterial({ color: 0x3a332d, roughness: 0.95 }),
      NR,
    );
  rock.frustumCulled = false;
  rock.count = 0;
  group.add(rock);
  const R = Array.from({ length: NR }, () => ({
    p: V(),
    v: V(),
    s: 1,
    spin: V(),
    rest: true,
    live: false,
  }));
  const m4 = new THREE.Matrix4(),
    q = new THREE.Quaternion(),
    e = new THREE.Euler(),
    sc = V();
  let rn = 0;
  function rockAt(p, v, s) {
    const r = R[rn++ % NR];
    r.p.copy(p);
    r.v.copy(v);
    r.s = s;
    r.spin.set(Math.random() * 4, Math.random() * 4, Math.random() * 4);
    r.rest = false;
    r.live = true;
    rock.count = Math.min(NR, rn);
  }

  /* ---------- the wall splitting, then the hole ---------- */
  const crackT = (() => {
    const c = document.createElement("canvas");
    c.width = c.height = 512;
    const x = c.getContext("2d");
    x.strokeStyle = "#000";
    x.lineCap = "round";
    const arm = (px, py, ang, len, w, d) => {
      x.lineWidth = w;
      x.beginPath();
      x.moveTo(px, py);
      for (let i = 0; i < 8; i++) {
        ang += (Math.random() - 0.5) * 0.7;
        px += (Math.cos(ang) * len) / 8;
        py += (Math.sin(ang) * len) / 8;
        x.lineTo(px, py);
        if (d < 2 && Math.random() < 0.25) {
          x.stroke();
          arm(
            px,
            py,
            ang + (Math.random() - 0.5) * 1.6,
            len * 0.5,
            w * 0.6,
            d + 1,
          );
          x.lineWidth = w;
          x.beginPath();
          x.moveTo(px, py);
        }
      }
      x.stroke();
    };
    for (let k = 0; k < 14; k++)
      arm(256, 256, (k / 14) * Math.PI * 2, 210 + Math.random() * 40, 9, 0);
    const g = x.createRadialGradient(256, 256, 0, 256, 256, 120);
    g.addColorStop(0, "#000");
    g.addColorStop(0.75, "rgba(0,0,0,.95)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    x.globalAlpha = 0;
    x.fillStyle = g;
    x.beginPath();
    x.arc(256, 256, 120, 0, 7);
    x.fill();
    return new THREE.CanvasTexture(c);
  })();
  const crack = new THREE.Mesh(
    new THREE.PlaneGeometry(34, 34),
    new THREE.MeshBasicMaterial({
      map: crackT,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -4,
    }),
  );
  crack.position.copy(at).addScaledVector(n, 0.6);
  crack.lookAt(tmp.copy(crack.position).add(n));
  crack.scale.setScalar(0.01);
  crack.visible = !top;
  group.add(crack);
  const pit = new THREE.Mesh(
    new THREE.CircleGeometry(9.5, 40),
    new THREE.MeshBasicMaterial({ color: 0x020202 }),
  );
  pit.position.copy(at).addScaledVector(n, 0.4);
  pit.lookAt(tmp.copy(pit.position).add(n));
  pit.scale.setScalar(0.01);
  pit.visible = !top;
  group.add(pit);
  {
    const g = pit.geometry.attributes.position;
    for (let i = 1; i < g.count; i++) {
      const k = 0.8 + Math.random() * 0.4;
      g.setXYZ(i, g.getX(i) * k, g.getY(i) * k, 0);
    }
  }

  /* ---------- the ball of teeth ---------- */
  const BR = 8,
    ball = new THREE.Group(),
    metal = new THREE.MeshStandardMaterial({
      color: 0x2a2622,
      metalness: 0.85,
      roughness: 0.35,
    });
  ball.add(new THREE.Mesh(new THREE.IcosahedronGeometry(BR, 2), metal));
  const NT = 140,
    teeth = new THREE.InstancedMesh(
      new THREE.ConeGeometry(0.9, 3.2, 5),
      new THREE.MeshStandardMaterial({
        color: 0x6a625a,
        metalness: 0.9,
        roughness: 0.25,
      }),
      NT,
    );
  for (let i = 0; i < NT; i++) {
    const yy = 1 - (2 * (i + 0.5)) / NT,
      r = Math.sqrt(1 - yy * yy),
      a = i * 2.39996,
      d = V(Math.cos(a) * r, yy, Math.sin(a) * r);
    q.setFromUnitVectors(up, d);
    m4.compose(d.clone().multiplyScalar(BR + 1.2), q, sc.set(1, 1, 1));
    teeth.setMatrixAt(i, m4);
  }
  ball.add(teeth);
  const glow = new THREE.PointLight(0xff7a3a, 0, 70, 1.6);
  ball.add(glow);
  // from the top: off the opening's middle toward your side, so its teeth grind the lip on the way down
  const HR = Z.HOLE || 15,
    rim = top ? at.clone().addScaledVector(side, HR + 1.5) : at,
    offC = top ? at.clone().addScaledVector(side, HR - BR * 0.55) : at;
  const startAt = top
      ? offC.clone().add(V(0, BR * 2.2, 0))
      : at.clone().addScaledVector(n, -BR),
    endAt = top
      ? offC.clone().add(V(0, -BR * 0.5, 0))
      : at.clone().addScaledVector(n, BR * 1.2);
  ball.visible = false;
  ball.position.copy(startAt);
  group.add(ball);
  const bv = V(),
    spin = V(1.6, 0.5, 2.2),
    G = 16 / (S * S); // (falling as quickly as the rest, with reduced motion)

  // the lights flicker with it
  const lights = [Z.hemi, Z.sun].filter(Boolean),
    base = lights.map((l) => l.intensity);

  function update(dt) {
    // what's already falling keeps falling
    for (let i = 0; i < Math.min(ND, dn); i++) {
      if (dl[i] <= 0) continue;
      dl[i] -= dt;
      const o = i * 3;
      dp[o] += dv[o] * dt;
      dp[o + 1] += dv[o + 1] * dt;
      dp[o + 2] += dv[o + 2] * dt;
      if (dp[o + 1] < 0.5) {
        dp[o + 1] = 0.5;
        dv[o + 1] = 0;
      }
    }
    dg.attributes.position.needsUpdate = true;
    for (let i = 0; i < rock.count; i++) {
      const r = R[i];
      if (!r.live) continue;
      if (!r.rest) {
        r.v.y -= 18 * dt;
        r.p.addScaledVector(r.v, dt);
        if (r.p.y < r.s * 0.6) {
          r.p.y = r.s * 0.6;
          if (Math.abs(r.v.y) > 4) {
            r.v.y *= -0.25;
            r.v.x *= 0.5;
            r.v.z *= 0.5;
          } else {
            r.rest = true;
          }
        }
      }
      e.set(r.spin.x * t, r.spin.y * t, r.spin.z * t);
      q.setFromEuler(r.rest ? e.set(r.spin.x, r.spin.y, 0) : e);
      m4.compose(r.p, q, sc.setScalar(r.s));
      rock.setMatrixAt(i, m4);
    }
    rock.instanceMatrix.needsUpdate = true;
    if (t < 0) return;
    t += dt;
    // the rumble: rising, then the teeth, then the fall
    const want =
      t < T.crack
        ? 0.15 + (0.45 * t) / T.crack
        : t < T.tip
          ? 0.85
          : t < T.land
            ? 0.6
            : landed
              ? Math.max(0, 1.2 - (t - T.land) * 0.5)
              : 0.5;
    shake = reduce ? 0 : want;
    lights.forEach((l, i) => {
      l.intensity =
        base[i] *
        (t < T.land + 1 && Math.random() < 0.12 + 0.25 * want
          ? 0.45 + Math.random() * 0.3
          : 1);
    });
    dust.material.opacity =
      Math.min(0.55, t * 0.12) *
      (t > T.end ? Math.max(0, 1 - (t - T.end) / 6) : 1);
    if (t > 1.2 * S && t < T.end && Math.random() < dt * (reduce ? 25 : 70)) {
      const p = fromDome();
      dustAt(
        p,
        V(
          (Math.random() - 0.5) * 2,
          -2 - Math.random() * 3,
          (Math.random() - 0.5) * 2,
        ),
        12,
      );
    }
    if (t > 2.5 * S && t < T.land && Math.random() < dt * 5) {
      const p = fromDome();
      rockAt(p, V(0, -2, 0), 0.4 + Math.random() * 1.2);
      if (sparks && Math.random() < 0.5)
        sparks.emit(p, V(0, -1, 0), 14, {
          speed: 5,
          spread: 1,
          life: 1,
          kind: 1,
        });
    }
    // the wall splits
    // (from the top: the grinding seen at the lip before it shows)
    if (t > T.crack && t < T.chew && top && sparks && Math.random() < dt * 14)
      sparks.emit(
        tmp
          .copy(rim)
          .add(V((Math.random() - 0.5) * 6, 0, (Math.random() - 0.5) * 6)),
        n,
        10,
        { speed: 6, spread: 0.8, life: 0.8, kind: 1 },
      );
    if (t > T.crack && !top) {
      const k = Math.min(1, (t - T.crack) / (T.chew - T.crack));
      crack.scale.setScalar(0.2 + 0.8 * k);
      if (sparks && Math.random() < dt * 20)
        sparks.emit(
          tmp
            .copy(at)
            .add(
              V(
                (Math.random() - 0.5) * 20 * k,
                (Math.random() - 0.5) * 20 * k,
                0,
              ),
            ),
          n,
          10,
          { speed: 6, spread: 0.8, life: 0.8, kind: 1 },
        );
    }
    // the teeth chew through, spitting rock
    if (t > T.chew && t < T.tip) {
      const k = (t - T.chew) / (T.tip - T.chew);
      ball.visible = true;
      glow.intensity = 900 * k;
      ball.position.lerpVectors(startAt, endAt, k);
      ball.rotation.x += spin.x * dt * 3;
      ball.rotation.z += spin.z * dt * 3;
      pit.scale.setScalar(Math.min(1, 0.2 + k * 1.2));
      through = k > 0.4;
      const src = top ? rim : at; // (where the teeth bite: the lip, or the wall)
      if (Math.random() < dt * 14)
        rockAt(
          tmp.copy(src).addScaledVector(n, 2),
          V()
            .copy(n)
            .multiplyScalar(8 + Math.random() * 10)
            .add(
              V(
                (Math.random() - 0.5) * 8,
                Math.random() * 6,
                (Math.random() - 0.5) * 8,
              ),
            ),
          0.5 + Math.random(),
        );
      if (sparks && Math.random() < dt * 25)
        sparks.emit(
          top ? src.clone() : tmp.copy(ball.position).addScaledVector(n, BR),
          n,
          18,
          { speed: 10, spread: 1.2, life: 0.8, kind: 1 },
        );
      if (Math.random() < dt * 30)
        dustAt(
          tmp.copy(src).addScaledVector(n, 3 + Math.random() * 5),
          V()
            .copy(n)
            .multiplyScalar(2 + Math.random() * 3)
            .add(V(0, -1, 0)),
          10,
        );
    }
    // it tips free and falls, through the catwalks, to the floor
    if (t >= T.tip && !landed) {
      // (from the top: tipped off the lip outward, toward your side, so it falls past the tower in the middle)
      if (bv.lengthSq() === 0) {
        if (top) bv.copy(side).multiplyScalar(7 / S);
        else bv.copy(n).multiplyScalar(6);
      }
      bv.y -= G * dt;
      ball.position.addScaledVector(bv, dt);
      ball.rotation.x += dt * 1.4;
      ball.rotation.y += dt * 0.8;
      glow.intensity *= Math.exp(-dt);
      if (ball.position.y < 7 && !ball.userData.deck) {
        ball.userData.deck = true;
        for (let k = 0; k < 8; k++)
          rockAt(
            ball.position,
            V(
              (Math.random() - 0.5) * 14,
              4 + Math.random() * 6,
              (Math.random() - 0.5) * 14,
            ),
            0.3 + Math.random() * 0.6,
          );
      }
      if (ball.position.y <= BR) {
        ball.position.y = BR;
        landed = true;
        shake = reduce ? 0 : 1.4;
        for (let k = 0; k < (reduce ? 40 : 140); k++)
          dustAt(
            tmp
              .copy(ball.position)
              .add(
                V(
                  (Math.random() - 0.5) * 20,
                  Math.random() * 4,
                  (Math.random() - 0.5) * 20,
                ),
              ),
            V(
              (Math.random() - 0.5) * 8,
              1 + Math.random() * 3,
              (Math.random() - 0.5) * 8,
            ),
            14,
          );
        if (sparks)
          sparks.emit(ball.position.clone(), up, 120, {
            speed: 14,
            spread: 1.5,
            life: 1.4,
            kind: 1,
          });
        for (let k = 0; k < 10; k++)
          rockAt(
            ball.position,
            V(
              (Math.random() - 0.5) * 20,
              6 + Math.random() * 8,
              (Math.random() - 0.5) * 20,
            ),
            0.4 + Math.random() * 0.8,
          );
      }
    }
    if (t >= T.end && !done) {
      done = true;
      lights.forEach((l, i) => {
        l.intensity = base[i];
      });
      if (resolve) resolve();
    }
  }
  return {
    play() {
      if (t < 0) t = 0;
      return new Promise((r) => {
        if (done) r();
        else resolve = r;
      });
    },
    // straight to the end of it (the hole open, the ball on the floor): for the tests that are about the fight
    skip() {
      t = T.end + 6;
      crack.scale.setScalar(1);
      pit.scale.setScalar(1);
      ball.visible = true;
      ball.position
        .copy(
          top
            ? offC.clone().addScaledVector(side, 14)
            : at.clone().addScaledVector(n, BR * 2),
        )
        .setY(BR);
      landed = true;
      through = true;
      dust.material.opacity = 0;
      if (!done) {
        done = true;
        lights.forEach((l, i) => {
          l.intensity = base[i];
        });
        if (resolve) resolve();
      }
    },
    update,
    hole,
    group,
    ball,
    get shake() {
      return shake;
    },
    get done() {
      return done;
    },
    get through() {
      return through;
    },
    get t() {
      return t;
    },
  };
}
