/* Escenografía de CRONOS. Terreno, materiales y elementos ambientales. */
(() => {
  if (!window.AFRAME) return;
  const T = AFRAME.THREE;
  const TAU = Math.PI * 2;
  const terrainSpan = 210;
  const cambrianDivisions = 128;
  const color = value => new T.Color(value);
  const swampPools = [
    [-6.1, -7.5, 4.4, 2.5], [2.8, -13.7, 3.6, 2.25], [9.7, -6.9, 2.6, 1.7],
    [-6.9, 8.2, 3.15, 1.92], [13.3, 2.5, 2.65, 1.4]
  ];

  const biomes = [
    { zenith: '#061520', horizon: '#296570', low: '#163b43', light: '#b0e4ea', fog: '#24555d', near: 5.5, far: 37,
      floor: ['#3a4a47', '#716b58', '#9e8a66'], stone: ['#35494a', '#626c62', '#6b6556'], sky: 0, dust: '#a9e3d9' },
    { zenith: '#2d4d47', horizon: '#a4ad87', low: '#3b5445', light: '#fff0be', fog: '#78896e', near: 15.5, far: 66,
      floor: ['#2e2c22', '#444f3b', '#6a5e47'], stone: ['#3f4839', '#53614f', '#6b6553'], sky: 1, dust: '#decaa0' },
    { zenith: '#366077', horizon: '#cab38d', low: '#49645c', light: '#ffe2a5', fog: '#a49f82', near: 25, far: 119,
      floor: ['#304337', '#65734d', '#a18f61'], stone: ['#344846', '#596254', '#7b7d66'], sky: 2, dust: '#ffefd0' },
    { zenith: '#263b61', horizon: '#bbcfda', low: '#667784', light: '#ffe9d5', fog: '#a4bccd', near: 25, far: 129,
      floor: ['#657c8a', '#aebcc1', '#e0e7e5'], stone: ['#56616a', '#6f797e', '#929da2'], sky: 3, dust: '#f1faff' }
  ];

  function randomFrom(seed) {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function hash(x, z) {
    const n = Math.imul(x, 374761393) + Math.imul(z, 668265263);
    return ((Math.imul(n ^ (n >>> 13), 1274126177) >>> 0) / 4294967295);
  }

  function noise(x, z) {
    const ix = Math.floor(x), iz = Math.floor(z);
    let a = x - ix, b = z - iz;
    a *= a * (3 - 2 * a);
    b *= b * (3 - 2 * b);
    return T.MathUtils.lerp(
      T.MathUtils.lerp(hash(ix, iz), hash(ix + 1, iz), a),
      T.MathUtils.lerp(hash(ix, iz + 1), hash(ix + 1, iz + 1), a), b
    );
  }

  function terrainHeight(x, z, index) {
    const away = T.MathUtils.smoothstep(Math.hypot(x * .94, z + 4), 10.5, 22);
    const broad = noise(x * .082 + index * 29, z * .082);
    const fine = noise(x * .27, z * .27 + index * 31);
    const seabed = index === 0 ? (noise(x*.21+40, z*.24)-.48)*.22 : 0;
    return -.075 + (fine - .5) * .12 + seabed + away * ((broad - .41) * [3.5, 2.8, 7, 4.9][index] + fine * .68);
  }

  // Match the triangles rendered by PlaneGeometry so feet and shadows follow its actual surface.
  function terrainSurfaceHeight(x, z, index = 0) {
    const half = terrainSpan / 2;
    const divisions = index === 0 ? cambrianDivisions : 142;
    const step = terrainSpan / divisions;
    const column = T.MathUtils.clamp((x + half) / step, 0, divisions);
    const row = T.MathUtils.clamp((z + half) / step, 0, divisions);
    const ix = Math.min(Math.floor(column), divisions - 1);
    const iz = Math.min(Math.floor(row), divisions - 1);
    const dx = column - ix, dz = row - iz;
    const left = ix * step - half, near = iz * step - half;
    const h10 = terrainHeight(left + step, near, index);
    const h01 = terrainHeight(left, near + step, index);
    if (dx + dz <= 1) {
      const h00 = terrainHeight(left, near, index);
      return h00 + dx * (h10 - h00) + dz * (h01 - h00);
    }
    const h11 = terrainHeight(left + step, near + step, index);
    return h11 + (1 - dx) * (h01 - h11) + (1 - dz) * (h10 - h11);
  }
  const cambrianBed = (x, z) => terrainSurfaceHeight(x, z);

  function jurassicBase(x, z, radius) {
    const center = terrainSurfaceHeight(x, z, 2);
    const downslope = Math.min(center, terrainSurfaceHeight(x - radius, z, 2),
      terrainSurfaceHeight(x + radius, z, 2), terrainSurfaceHeight(x, z - radius, 2),
      terrainSurfaceHeight(x, z + radius, 2));
    return T.MathUtils.lerp(center, downslope, .56);
  }

  // Instance indexes from the deterministic layout imported into Cámbrico - entorno y rutas.blend.
  const rockMoves = {
    blocks: {
      56: [1.6755, -7.6702], 97: [4.8441, 3.6963], 101: [-1.5908, 3.5029],
      109: [5.5555, -2.9224], 125: [3.5707, 1.3836], 148: [4.1445, -1.8999],
      153: [5.7877, 7.7103], 173: [3.3507, 1.6595], 180: [-1.1982, -3.769]
    },
    ledges: {
      23: [-8.0431, 1.3109], 24: [-4.9488, 3.9709], 27: [7.4382, 3.1268]
    }
  };

  function placeCambrianRocks(entries, moves) {
    for (const [index, [x, z]] of Object.entries(moves)) {
      const rock = entries[index];
      rock.y += cambrianBed(x, z) - cambrianBed(rock.x, rock.z);
      rock.x = x;
      rock.z = z;
    }
  }

  const noiseGLSL = `
    float h(vec3 p) {
      p = fract(p * 0.3183099 + vec3(.11, .31, .52));
      p *= 17.0;
      return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
    }
    float nf(vec3 p) {
      vec3 i = floor(p), f = fract(p);
      f = f * f * (3.0 - 2.0 * f);
      return mix(mix(mix(h(i), h(i+vec3(1,0,0)), f.x),
                     mix(h(i+vec3(0,1,0)), h(i+vec3(1,1,0)), f.x), f.y),
                 mix(mix(h(i+vec3(0,0,1)), h(i+vec3(1,0,1)), f.x),
                     mix(h(i+vec3(0,1,1)), h(i+vec3(1,1,1)), f.x), f.y), f.z);
    }
    float clouds(vec3 p) {
      return nf(p)*.55 + nf(p*2.13)*.26 + nf(p*4.37)*.13 + nf(p*8.17)*.06;
    }
  `;

  function sky(stage, biome) {
    const uniforms = {
      time: { value: 0 }, mode: { value: biome.sky }, zenith: { value: color(biome.zenith) },
      horizon: { value: color(biome.horizon) }, low: { value: color(biome.low) },
      lightColor: { value: color(biome.light) }, fogTint: { value: color(biome.fog || biome.horizon) }
    };
    const material = new T.ShaderMaterial({
      uniforms, side: T.BackSide, depthWrite: false, fog: false, toneMapped: false,
      vertexShader: `
        varying vec3 vDirection;
        void main() {
          vDirection = position;
          vec3 center = cameraPosition;
          gl_Position = projectionMatrix * viewMatrix * vec4(center + position, 1.0);
        }`,
      fragmentShader: `
        uniform float time, mode;
        uniform vec3 zenith, horizon, low, lightColor, fogTint;
        varying vec3 vDirection;
        ${noiseGLSL}
        void main() {
          vec3 d = normalize(vDirection);
          float rise = abs(d.y);
          vec3 c = mix(horizon, d.y < 0.0 ? low : zenith, pow(rise, .56));
          if (mode < .5) {
            vec3 lightDir = normalize(vec3(-.37,.82,-.4));
            float beam = max(dot(d, lightDir), 0.0);
            c = mix(low, zenith, smoothstep(-.64,.17,d.y));
            c = mix(c, horizon, .19 + .42 * smoothstep(-.22,.67,d.y));
            float overhead = smoothstep(.12,.75,d.y);
            c += lightColor * (.054*overhead + .17*pow(beam,7.0) + .13*pow(beam,31.0));
            if (d.y > .12) {
              // Intersect the view ray with the surface so the ripples stay in the world during a walk.
              vec2 water = cameraPosition.xz + d.xz * ((14.0-cameraPosition.y) / d.y);
              float drift = time*.36;
              vec2 wave = water + vec2(
                .86*sin(dot(water,vec2(.39,.31)) + drift),
                .70*cos(dot(water,vec2(-.34,.45)) - drift*.8)
              );
              float crossWave = sin(dot(wave,vec2(1.97,-1.16)) + drift*.62);
              float b = sin(dot(wave,vec2(-.65,1.63)) + drift*.93 + .68*sin(wave.x*.54));
              float a = sin(dot(wave,vec2(1.55,.82)) - drift*1.32 + .6*sin(wave.y*.77) + .54*b + .27*crossWave);
              float slope = .62*a + .28*b + .10*crossWave;
              float interruption = smoothstep(-.65,.78,b + .24*crossWave);
              float bands = smoothstep(.75,.995,a)*(.24 + .64*interruption)
                + smoothstep(.82,.99,b)*(.15 + .29*smoothstep(-.26,.88,a));
              float lighting = .38 + .62*pow(beam,5.0);
              c += lightColor * overhead * lighting * (.048*slope + .195*bands);
            }
          } else if (mode < 3.5) {
            vec3 sun = normalize(vec3(-.42, mode < 1.5 ? .29 : .36, -.88));
            float sunDot = max(dot(d, sun), 0.0);
            vec3 q = vec3(d.xz / max(d.y+.22, .2), d.y*1.8).xzy;
            float mist = clouds(q * (mode > 2.5 ? 2.9 : 4.5) + vec3(time*.027, 1.9, time*.015));
            float mask = smoothstep(.42,.7,mist) * smoothstep(-.045,.18,d.y);
            c = mix(c, mix(horizon,lightColor,.33), mask * .7);
            c += lightColor * (pow(sunDot,13.0)*.07 + pow(sunDot,63.0)*.17 + pow(sunDot,680.0)*.55);
          } else {
            float nebula = pow(clouds(d * 5.3 + vec3(1.0,2.0,4.0)), 3.0);
            c += horizon * nebula * .55;
            vec3 s = d*335.0;
            float star = step(.989,h(floor(s))) * (1.0 - smoothstep(.10,.36,length(fract(s)-.5)));
            c += lightColor * star * (.6 + .3 * cos(time*1.5+h(floor(s))*59.0));
          }
          if (mode < 3.5) c = mix(fogTint,c,smoothstep(.018,.19,rise));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`
    });
    const mesh = new T.Mesh(new T.SphereGeometry(143, 44, 24), material);
    mesh.renderOrder = 100;
    mesh.frustumCulled = false;
    stage.group.add(mesh);
    stage.ticks.push(t => { uniforms.time.value = t; });
  }

  function grainTexture(index) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const context = canvas.getContext('2d');
    const frame = context.createImageData(128, 128);
    const { data } = frame;
    const random = randomFrom(224 + index * 43);
    for (let z = 0; z < 128; z++) {
      for (let x = 0; x < 128; x++) {
        const fine = noise(x / 3, z / 3);
        const shape = index === 0 ? .5 + .5 * Math.sin(z * .25 + noise(x / 21, z / 30) * 7) :
          noise(x / 7 + 100, z / 9);
        const soil = index === 1 ? 29 * noise(x / 17, z / 14 + 140) - 13 : 0;
        const value = 172 + 24 * fine + 23 * shape + 35 * random() + soil;
        const offset = (z * 128 + x) * 4;
        data[offset] = data[offset + 1] = data[offset + 2] = value;
        data[offset + 3] = 255;
      }
    }
    context.putImageData(frame, 0, 0);
    const texture = new T.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.repeat.setScalar(index === 1 ? 54 : 31);
    texture.anisotropy = 4;
    return texture;
  }

  function cambrianSediment(tint, x, z, sand, silt, shale) {
    const edge = (noise(x*.38 + 18, z*.37 + 11) - .5) * .38;
    const bank = Math.abs(x + z*.17 - .9*Math.sin(z*.46));
    const passage = 1 - T.MathUtils.smoothstep(bank + edge, .65, 3.05);
    const sandbar = passage * (1 - T.MathUtils.smoothstep(Math.abs(z + 4.3), 2.8, 9.2));
    tint.lerp(sand, sandbar * .68);

    const basin = Math.hypot((x + 1.2)/5.0, (z - 5.2)/4.0);
    const fineSilt = 1 - T.MathUtils.smoothstep(basin + edge, .18, 1.2);
    tint.lerp(silt, fineSilt * .83);

    const shelf = Math.hypot((x - 6.3)/3.8, (z - .48*x + 2.4)/6.2);
    const exposedShale = 1 - T.MathUtils.smoothstep(shelf - edge, .22, 1.33);
    tint.lerp(shale, exposedShale * .63);
  }

  function carboniferousSoil(tint, x, z, mud, litter, light) {
    const edge = (noise(x * .71 + 3, z * .61) - .5) * .3;
    let shore = 0;
    for (const [px, pz, width, depth] of swampPools) {
      const distance = Math.hypot((x - px) / width, (z - pz) / depth);
      shore = Math.max(shore, 1 - T.MathUtils.smoothstep(distance + edge, .68, 1.5));
    }
    const exposed = noise(x * .20 + 34, z * .26 + 52);
    const gap = noise(x * .14 + 11, z * .16 + 36);
    tint.lerp(litter, T.MathUtils.smoothstep(exposed + edge, .51, .77) * .55);
    tint.lerp(light, T.MathUtils.smoothstep(gap, .56, .91) * (.42 - shore * .26));
    tint.lerp(mud, shore * .79);
  }

  function terrainDetailTexture() {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = size;
    const context = canvas.getContext('2d');
    const frame = context.createImageData(size, size);
    const { data } = frame;
    const random = randomFrom(22839);
    const wrap = value => (value + size) % size;
    const smooth = T.MathUtils.smoothstep;
    function tileNoise(x, z, cells) {
      const u = x * cells / size, v = z * cells / size;
      const ix = Math.floor(u), iz = Math.floor(v);
      const nextX = (ix + 1) % cells, nextZ = (iz + 1) % cells;
      const sx = smooth(u - ix, 0, 1), sz = smooth(v - iz, 0, 1);
      const seed = cells * 31;
      const a = T.MathUtils.lerp(hash(ix + seed, iz), hash(nextX + seed, iz), sx);
      const b = T.MathUtils.lerp(hash(ix + seed, nextZ), hash(nextX + seed, nextZ), sx);
      return T.MathUtils.lerp(a, b, sz);
    }
    for (let z = 0; z < size; z++) {
      for (let x = 0; x < size; x++) {
        const i = (z * size + x) * 4;
        data[i] = 255 * (.67 * tileNoise(x, z, 5) + .33 * tileNoise(x, z, 14));
        data[i + 1] = 255 * (.55 * tileNoise(x, z, 29) + .45 * tileNoise(x, z, 67));
        data[i + 2] = 52 + 33 * tileNoise(x, z, 48) + 24 * random();
        data[i + 3] = 255;
      }
    }
    // The blue channel stores gravel relief at the scale of the walkable surface.
    for (let i = 0; i < 690; i++) {
      const x = Math.floor(random() * size), z = Math.floor(random() * size);
      const angle = random() * TAU, c = Math.cos(angle), s = Math.sin(angle);
      const rx = 1 + Math.pow(random(), 2.4) * 5.5;
      const rz = rx * (.34 + .47 * random());
      const radius = Math.ceil(rx + 1), depth = 48 + random() * 65;
      for (let dz = -radius; dz <= radius; dz++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const u = (dx * c + dz * s) / rx, v = (dz * c - dx * s) / rz;
          const edge = Math.abs(u) * .19 + Math.hypot(u, v);
          if (edge > 1.12) continue;
          const point = (wrap(z + dz) * size + wrap(x + dx)) * 4 + 2;
          data[point] += depth * (1 - smooth(edge, .32, .94)) - 18 * smooth(edge, .81, 1.08);
        }
      }
    }
    context.putImageData(frame, 0, 0);
    const texture = new T.CanvasTexture(canvas);
    texture.wrapS = texture.wrapT = T.RepeatWrapping;
    texture.anisotropy = 4;
    return texture;
  }

  function landTerrainMaterial(index) {
    const material = new T.MeshStandardMaterial({
      name: 'Sedimentos y roca expuesta', vertexColors: true,
      map: terrainDetailTexture(), roughness: .93
    });
    material.defines.CRONOS_TERRAIN = index;
    material.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 sedimentPosition;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vec4 terrainPoint = vec4(position, 1.0);
          #ifdef USE_INSTANCING
            terrainPoint = instanceMatrix * terrainPoint;
          #endif
          sedimentPosition = (modelMatrix * terrainPoint).xyz;
        `);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 sedimentPosition;')
        .replace('#include <map_fragment>', '')
        .replace('#include <color_fragment>', `#include <color_fragment>
          vec3 p = sedimentPosition;
          vec2 projected = p.xz + p.y * vec2(.51, -.38);
          vec3 field = texture2D(map, projected * .078).rgb;
          vec3 detail = texture2D(map, projected * .61 + vec2(.23, .71)).rgb;
          float down = clamp(dot(normalize(vNormal), viewMatrix[1].xyz), 0.0, 1.0);
          float slope = 1.0 - down;
          float height = smoothstep(1.0, 8.2, p.y);
          float exposed = smoothstep(.10, .47, slope + .20 * height + (field.r - .50) * .27);
          float nearDetail = 1.0 - smoothstep(9.0, 37.0, length(vViewPosition));
          float gravelPatch = smoothstep(.20, .66, .59 * field.g + .41 * detail.r);
          float grit = smoothstep(.32, .66, detail.b) * mix(.46, 1.0, gravelPatch);

          vec3 weather = texture2D(map, vec2(p.x + .43 * p.z, p.y + .21 * p.z) * .106).rgb;
          float beds = p.y * .69 + dot(p.xz, vec2(.113, -.071)) + 1.38 * (weather.r - .50) + .39 * (field.r - .50);
          float phase = abs(fract(beds + .5) - .5);
          float width = min(.32, fwidth(beds));
          float joint = smoothstep(.36, .79, weather.r + .27 * field.g - .12);
          float seam = (1.0 - smoothstep(.052, .168 + width, phase)) * joint;
          float shelf = smoothstep(.07, .23, phase) * (1.0 - smoothstep(.26, .48, phase)) * joint;
          float wash = smoothstep(.20, .77, .53 * weather.r + .47 * weather.g);
          vec3 earth = diffuseColor.rgb * mix(vec3(.72, .65, .56), vec3(1.13, 1.07, .94), field.r);
          earth *= .85 + .38 * field.g + nearDetail * (.30 * (detail.g - .50) + .42 * grit);
          vec3 rock = mix(diffuseColor.rgb, vec3(.203, .164, .110), .35);
          rock *= .64 + .32 * field.r + .23 * field.g + .30 * wash + .10 * shelf - .174 * seam;
          rock *= mix(vec3(1.16, 1.02, .83), vec3(.76, .87, .88), smoothstep(.30, .73, .62 * field.r + .38 * wash));
          float surfaceRelief = mix(
            .017 * field.g + nearDetail * (.008 * detail.g + .015 * grit),
            .037 * field.g + .044 * weather.g + .017 * shelf - .021 * seam, exposed);
          #if CRONOS_TERRAIN == 3
            float snowTone = smoothstep(.14, .37, diffuseColor.b - .39 * diffuseColor.r);
            float wind = .58 * field.r + .42 * weather.g;
            float bare = smoothstep(.19, .52, slope + (wind - .51) * .39 + .11 * height);
            float snow = snowTone * (1.0 - bare * .90);
            vec3 gravel = mix(diffuseColor.rgb*vec3(.76,.72,.64),vec3(.111,.121,.125),.28 + bare*.38);
            gravel *= .72 + .39*field.r + .20*field.g + .16*wash + .13*shelf - .21*seam + .25*grit*nearDetail;
            vec3 frost = mix(vec3(.29,.38,.47),vec3(.60,.67,.72),.31 + .34*wind + .22*detail.g);
            frost *= .91 + .11*field.g + nearDetail*(.047*grit + .05*(detail.g-.5));
            diffuseColor.rgb = mix(gravel, frost, snow);
            surfaceRelief = mix(surfaceRelief * .86, .021*field.g + .025*weather.r + nearDetail*.009*detail.g, snow);
          #elif CRONOS_TERRAIN == 1
            float damp = 1.0 - smoothstep(.32, .67, field.r + .19 * slope);
            vec3 litter = earth * mix(vec3(.80,.76,.66),vec3(1.11,1.09,.93),field.g);
            vec3 mud = earth * vec3(.78,.83,.76) + vec3(.021,.027,.018);
            diffuseColor.rgb = mix(mix(litter, mud, damp*.69), rock*vec3(.79,.91,.72), exposed*.63);
            surfaceRelief *= 1.0 - .36*damp;
          #else
            diffuseColor.rgb = mix(earth, rock, exposed);
          #endif
        `)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          vec3 tangentX = dFdx(-vViewPosition), tangentY = dFdy(-vViewPosition);
          vec3 detX = cross(tangentY, normal), detY = cross(normal, tangentX);
          float determinant = dot(tangentX, detX);
          vec3 gradient = sign(determinant) * (dFdx(surfaceRelief) * detX + dFdy(surfaceRelief) * detY);
          if (abs(determinant) > 1e-9) {
            float facing = smoothstep(.05, .24, abs(dot(normal, normalize(vViewPosition))));
            normal = normalize(abs(determinant) * normal - gradient * facing);
          }
        `);
    };
    return material;
  }

  function jurassicSoil(tint, x, z, clay, litter, shade) {
    const t = T.MathUtils.smoothstep;
    const edge = (noise(x * .69 + 18, z * .64) - .5) * .8;
    const bank = Math.abs(x + 2.1 * Math.sin(z * .19) + .35);
    const trail = 1 - t(bank + edge, .62, 2.25);
    const opening = 1 - t(Math.hypot((x - 5.4) / 5.1, (z - 8.7) / 4.9) + edge * .3, .35, 1.25);
    const canopy = t(noise(x * .24 + 19, z * .21 + 32), .43, .78);
    tint.lerp(shade, canopy * (1 - trail) * .54);
    tint.lerp(litter, t(noise(x * .49 - 5, z * .37 + 32), .48, .8) * (1 - trail) * .51);
    tint.lerp(clay, Math.max(trail * .74, opening * .62));
  }

  function steppeExposure(x, z) {
    const drifts = .66 * noise(x*.155 + 12, z*.205 + 43) + .34 * noise(x*.35 - 14, z*.29 + 17);
    return T.MathUtils.smoothstep(drifts, .28, .72);
  }

  function landscapeSurface(stage, biome, index) {
    const divisions = index === 0 ? cambrianDivisions : 142;
    const geometry = new T.PlaneGeometry(terrainSpan, terrainSpan, divisions, divisions);
    geometry.rotateX(-Math.PI / 2);
    const { position } = geometry.attributes;
    const shades = biome.floor.map(color);
    const sediment = index === 0 ? ['#a59473', '#405850', '#566168'].map(color) : null;
    const soil = index === 1 ? ['#303e32', '#4b6244', '#91805b'].map(color) : null;
    const jurassic = index === 2 ? ['#a0865c', '#716047', '#3a5839'].map(color) : null;
    const steppe = index === 3 ? ['#aabec9', '#d6e2e6', '#8a7961'].map(color) : null;
    const tint = new T.Color();
    const rgb = new Float32Array(position.count * 3);
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), z = position.getZ(i);
      position.setY(i, terrainHeight(x, z, index));
      const mix = noise(x * .18 + 17, z * .19 + index * 9);
      tint.copy(shades[0]).lerp(shades[1], T.MathUtils.smoothstep(mix, .16, .63));
      tint.lerp(shades[2], T.MathUtils.smoothstep(mix, .57, .91));
      if (sediment) cambrianSediment(tint, x, z, ...sediment);
      if (soil) carboniferousSoil(tint, x, z, ...soil);
      if (jurassic) jurassicSoil(tint, x, z, ...jurassic);
      if (steppe) {
        tint.copy(steppe[0]).lerp(steppe[1], mix*.78);
        tint.lerp(steppe[2], T.MathUtils.smoothstep(steppeExposure(x,z), .36, .78)*.97);
      }
      tint.multiplyScalar(.79 + .29 * noise(x * .47, z * .44 + 61));
      tint.toArray(rgb, i * 3);
    }
    geometry.setAttribute('color', new T.BufferAttribute(rgb, 3));
    geometry.computeVertexNormals();
    const texture = index === 0 ? grainTexture(index) : null;
    const material = index === 0 ? new T.MeshStandardMaterial({
      vertexColors: true, map: texture, bumpMap: texture, bumpScale: .155, roughness: .92
    }) : (stage.landTerrain = landTerrainMaterial(index));
    if (index === 0) {
      const clock = { value: 0 };
      material.onBeforeCompile = shader => {
        shader.uniforms.cronosTime = clock;
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec2 causticPosition;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\ncausticPosition = position.xz;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>
            uniform float cronosTime;
            varying vec2 causticPosition;
            ${noiseGLSL}`)
          .replace('#include <color_fragment>', `#include <color_fragment>
            vec2 bed = causticPosition;
            float silt = nf(vec3(bed*.46,3.4));
            float specks = nf(vec3(bed*18.0,7.2));
            float matShape = nf(vec3(bed*.33 + vec2(silt*.83,silt*.56),21.8));
            float matEdge = matShape + silt*.30 + .17*nf(vec3(bed*1.8,2.7));
            float biofilm = smoothstep(.75,.89,matEdge);
            vec3 wetMat = mix(vec3(.042,.052,.024),vec3(.083,.096,.044),specks);
            diffuseColor.rgb = mix(diffuseColor.rgb*(.84 + silt*.27 + specks*.15),wetMat,biofilm*.88);
            vec2 p = bed * 2.1 + vec2(silt*2.7,silt*2.0);
            float t = cronosTime*.51;
            float a = sin(p.x + .91*sin(p.y*1.41+t) + t*.66);
            float b = cos(p.y*.93 + 1.05*cos(p.x*1.15-t) - t*.5);
            float lines = pow(1.0-clamp(abs(a*b)*2.9,0.0,1.0), 6.0);
            float ripple = sin(bed.y*15.0 + bed.x*3.8 + 2.0*sin(bed.x*1.29) + silt*5.3);
            float rippleWeight = smoothstep(.16,.74,silt)*(1.0-biofilm*.78);
            float mineralGrain = nf(vec3(bed*7.9,15.3));
            diffuseColor.rgb *= .90 + .14*mineralGrain + .095*ripple*rippleWeight;
            float lightField = (.24 + .60*smoothstep(.25,.82,silt))*(1.0-biofilm*.36);
            diffuseColor.rgb += vec3(.041,.067,.064) * lines * lightField;

          `);
      };
      stage.ticks.push(time => { clock.value = time; });
    }
    const mesh = new T.Mesh(geometry, material);
    if (index === 2) mesh.name = 'Jurásico: suelo del valle';
    if (index === 3) mesh.name = 'Pleistoceno: suelo y nieve';
    stage.group.add(mesh);
  }

  function instances(stage, geometry, material, entries, name = '') {
    if (!entries.length) return;
    const object = new T.InstancedMesh(geometry, material, entries.length);
    object.name = name;
    const transform = new T.Object3D();
    entries.forEach((entry, index) => {
      const { x, y, z, sx, sy, sz, yaw = 0, tilt = 0, tint } = entry;
      transform.position.set(x, y, z);
      transform.scale.set(sx, sy, sz);
      transform.rotation.set(0, yaw, tilt);
      transform.updateMatrix();
      object.setMatrixAt(index, transform.matrix);
      if (tint) object.setColorAt(index, tint);
    });
    object.computeBoundingSphere();
    stage.group.add(object);
  }

  // Keep distant sectors out of the draw when the visitor is facing the other way.
  function sectorInstances(stage, geometry, material, entries, name) {
    const sectors = Array.from({ length: 8 }, () => []);
    for (const entry of entries) {
      const sector = (8 + Math.round(Math.atan2(entry.z, entry.x) * 8 / TAU)) % 8;
      sectors[sector].push(entry);
    }
    for (const sector of sectors) instances(stage, geometry, material, sector, name);
  }

  function cambrianStone(roughness, flatShading) {
    const material = new T.MeshStandardMaterial({ roughness, flatShading });
    material.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vRock;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvRock = (instanceMatrix * vec4(position, 1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vRock;
          ${noiseGLSL}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float grain = nf(vRock * 16.0);
          float patches = nf(vRock * 3.1);
          float strata = sin(vRock.y * 19.0 + vRock.x * 1.6 + patches * 4.0);
          diffuseColor.rgb *= .73 + .31 * patches + .10 * grain + .046 * strata;
          diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(.88, 1.04, .84), smoothstep(.50, .81, patches) * .62);
          float shale = smoothstep(2.1,6.8,vRock.x);
          diffuseColor.rgb *= mix(vec3(1.10,1.025,.91),vec3(.91,1.0,1.11),shale);
        `);
    };
    return material;
  }

  function groundShadows(stage, entries, index = 0) {
    const points = [], strengths = [], indices = [];
    const sides = 12;
    for (const rock of entries) {
      if (Math.hypot(rock.x, rock.z) > 17 || rock.sy < .11) continue;
      const start = points.length / 3;
      points.push(rock.x, terrainSurfaceHeight(rock.x, rock.z, index) + .022, rock.z);
      strengths.push(rock.shade ?? .33);
      const c = Math.cos(rock.yaw), s = Math.sin(rock.yaw);
      for (let i = 0; i < sides; i++) {
        const angle = TAU * i / sides;
        const u = Math.cos(angle) * rock.sx * 1.32;
        const v = Math.sin(angle) * rock.sz * 1.32;
        const x = rock.x + u * c + v * s;
        const z = rock.z - u * s + v * c;
        points.push(x, terrainSurfaceHeight(x, z, index) + .022, z);
        strengths.push(0);
        indices.push(start, start + (i + 1) % sides + 1, start + i + 1);
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(points, 3));
    geometry.setAttribute('strength', new T.Float32BufferAttribute(strengths, 1));
    geometry.setIndex(indices);
    const material = new T.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
      vertexShader: `
        attribute float strength;
        varying float shade, distanceFromEye;
        void main() {
          vec4 view = modelViewMatrix * vec4(position, 1.0);
          shade = strength;
          distanceFromEye = length(view.xyz);
          gl_Position = projectionMatrix * view;
        }`,
      fragmentShader: `
        varying float shade, distanceFromEye;
        void main() {
          float alpha = shade * (1.0 - smoothstep(9.0, 20.0, distanceFromEye));
          gl_FragColor = vec4(.052, .075, .056, alpha);
          #include <colorspace_fragment>
        }`
    });
    stage.group.add(new T.Mesh(geometry, material));
  }

  function texturedStone(flatShading = false, cold = false) {
    const material = new T.MeshStandardMaterial({ roughness: .86, flatShading });
    material.defines.CRONOS_COLD_STONE = cold ? 1 : 0;
    material.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 stonePosition;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          #ifdef USE_INSTANCING
            stonePosition = (instanceMatrix * vec4(position,1.0)).xyz;
          #endif`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 stonePosition;
          ${noiseGLSL}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float nearDetail = 1.0 - smoothstep(6.0, 17.0, length(vViewPosition));
          float patches = nf(stonePosition * 2.8 + vec3(2.9,11.0,0.0));
          float chips = nf(stonePosition * 16.5 + vec3(0.0,3.1,0.0));
          float bedding = dot(stonePosition,vec3(.93,8.2,-.61)) + .81*patches + .14*chips;
          float strata = .5 + .5*sin(bedding*6.2831853);
          float softened = min(.16,.64*fwidth(bedding));
          float seam = (1.0-smoothstep(.018,.135+softened,abs(fract(bedding+.5)-.5)))
            * smoothstep(.40,.77,patches+.18*chips);
          float grain = .5;
          if (nearDetail > .004) grain = nf(stonePosition*51.0 + vec3(11.1,2.3,4.2));
          float moss = smoothstep(.52,.78,patches + .20*(chips-.5));
          float mineral = .65 + .46*chips + .16*patches + .14*strata - .23*seam;
          mineral += (grain-.5)*.24*nearDetail;
          vec3 stone = diffuseColor.rgb*mineral;
          #if CRONOS_COLD_STONE
            stone *= mix(vec3(1.03,.99,.92),vec3(.91,1.03,1.09),moss*.47);
          #else
            stone *= mix(vec3(1.035,1.0,.96),vec3(.78,1.11,.65),moss*.82);
          #endif
          diffuseColor.rgb = stone;
          float relief = .020*(chips-.5) + .009*(strata-.5) - .008*seam
            + nearDetail*.006*(grain-.5);
        `)
        .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
          roughnessFactor = clamp(roughnessFactor + .13*moss + .14*(chips-.5) - .09*seam, .72, .98);
        `)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
          vec3 surfaceX = dFdx(-vViewPosition);
          vec3 surfaceY = dFdy(-vViewPosition);
          vec3 right = cross(surfaceY,normal);
          vec3 up = cross(normal,surfaceX);
          float determinant = dot(surfaceX,right);
          vec3 slope = sign(determinant) * (dFdx(relief)*right + dFdy(relief)*up);
          if (abs(determinant) > 1e-9) {
            float incidence = abs(dot(normal,normalize(vViewPosition)));
            float bump = (.35+.65*nearDetail)*smoothstep(.035,.22,incidence);
            normal = normalize(abs(determinant)*normal - slope*bump);
          }
        `);
    };
    return material;
  }

  function scatterRocks(stage, biome, index, random) {
    const entries = [];
    for (let i = 0; i < 215; i++) {
      const angle = random() * TAU;
      const radius = 3.5 + Math.pow(random(), 1.7) * 66;
      const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
      const size = (.15 + Math.pow(random(), 3.7) * (index === 0 ? 2.6 : 1.8));
      if (size > .36 && Math.abs(x) < 6.7 && z < -3 && z > -14.5) continue;
      const rock = { x, z, y: terrainHeight(x, z, index) + size * (index === 0 ? -.07 : .13), sx: size * (1 + random() * .5),
        sy: size * (.28 + random() * .48), sz: size * (.63 + random() * .64),
        yaw: random() * TAU, tilt: (random() - .5) * .5, tint: color(biome.stone[i % 3]) };
      if (Math.abs(x) - rock.sx < 8 && z + rock.sz > -15 && z - rock.sz < 0 && size > .36) continue;
      if (index === 0 && radius < 8 && size > .68) continue;
      entries.push(rock);
    }
    const geometry = index === 0 ? new T.SphereGeometry(1, 14, 9) : new T.IcosahedronGeometry(1, 2);
    const p = geometry.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const warp = .79 + .41 * noise(p.getX(i) * 3 + p.getY(i) * 2, p.getZ(i) * 3);
      p.setXYZ(i, p.getX(i) * warp, p.getY(i) * warp, p.getZ(i) * warp);
    }
    if (index !== 1) geometry.computeVertexNormals();
    if (index === 0) {
      placeCambrianRocks(entries, rockMoves.blocks);
      groundShadows(stage, entries);
      instances(stage, geometry, cambrianStone(.96, false), entries, 'Cámbrico: bloques');
    } else if (index === 1) {
      stage.swampRocks = entries;
      sectorInstances(stage, geometry, texturedStone(), entries, 'Carbonífero: rocas');
    } else if (index === 2) {
      stage.jurassicRocks = entries;
      for (const rock of entries) {
        rock.y = jurassicBase(rock.x, rock.z, Math.max(rock.sx, rock.sz) * .62) - rock.sy * .08;
      }
      groundShadows(stage, entries, index);
      sectorInstances(stage, geometry, texturedStone(true), entries, 'Jurásico: rocas erosionadas');
    } else {
      for (const rock of entries) {
        rock.y = terrainSurfaceHeight(rock.x, rock.z, index) - rock.sy*.07;
      }
      stage.steppeRocks = entries;
      groundShadows(stage, entries, index);
      sectorInstances(stage, geometry, texturedStone(true, true), entries, 'Pleistoceno: grava y piedra');
    }
  }

  function jurassicRidgeHeight(x, z, variant) {
    const offset = variant ? 21 : 0;
    const sweep = variant ? -.32 : .23;
    const spine = x + z * sweep + .14 * (noise(z * 2.7 + offset, x * 1.7) - .5);
    const distance = Math.hypot(x * .96, z);
    const edge = 1 - T.MathUtils.smoothstep(distance, .34, .98);
    const shoulder = Math.max(0, 1 - Math.hypot((spine + .30) * 1.87, (z + .14) * 1.68));
    const high = Math.max(0, 1 - Math.hypot((spine - .20) * 1.60, (z - .16) * 1.54));
    const peaks = Math.max(shoulder * (variant ? .98 : .79), high * (variant ? .75 : .99));
    const ribs = noise(spine * 8.1 + offset + 17, z * 3.6 + 6);
    const crags = noise(x * 14.2 + offset - 5, z * 12.7 + 8);
    const incision = .16 * (1 - T.MathUtils.smoothstep(ribs, .22, .53));
    return edge * (.24 + .63 * Math.pow(peaks, .80) + .15 * ribs + .073 * crags - incision);
  }

  function ridgeGeometry(biome, index, variant = 0) {
    const segments = index >= 2 ? 27 : 20;
    const geometry = new T.PlaneGeometry(2, 2, segments, segments);
    geometry.rotateX(-Math.PI / 2);
    const { position } = geometry.attributes;
    const rgb = new Float32Array(position.count * 3);
    const base = color(biome.stone[1]), summit = color(index === 3 ? '#eef3f5' : biome.stone[2]);
    const mix = new T.Color();
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), z = position.getZ(i);
      const distance = Math.hypot(x * .89, z);
      const profile = index === 1 ? 1 - T.MathUtils.smoothstep(distance, .05, 1)
        : Math.max(0, 1 - Math.pow(distance, .84));
      const crags = noise(x * 8 + 18, z * 7 + 15);
      const y = index >= 2 ? jurassicRidgeHeight(x, z, variant) : profile * (.62 + crags * .56);
      position.setY(i, y);
      mix.copy(base).lerp(summit, T.MathUtils.smoothstep(y + noise(x * 7, z * 9) * .14, .38, .76));
      if (index === 3) mix.lerp(summit, .38 + crags*.16);
      if (index >= 2) mix.multiplyScalar(.91 + .19 * crags);
      mix.toArray(rgb, i * 3);
    }
    geometry.setAttribute('color', new T.BufferAttribute(rgb, 3));
    geometry.computeVertexNormals();
    return geometry;
  }

  function ridges(stage, biome, index, random) {
    const entries = [];
    for (let i = 0; i < 15; i++) {
      const a = (i / 15 + random() * .038) * TAU;
      const distance = 32 + random() * 32;
      entries.push({ x: Math.cos(a) * distance, z: Math.sin(a) * distance, y: -.6,
        sx: 9 + random() * 19, sy: index === 1 ? 2.3 + random() * 3.7 : index === 2 ? 12 + random() * 7 : 10.8 + random() * 11,
        sz: 9 + random() * 11, yaw: a });
    }
    if (index === 1) {
      instances(stage, ridgeGeometry(biome, index), stage.landTerrain, entries, 'Carbonífero: lomas');
      return;
    }
    const name = index === 2 ? 'Jurásico: laderas' : 'Pleistoceno: montañas';
    for (let variant = 0; variant < 2; variant++) {
      instances(stage, ridgeGeometry(biome, index, variant), stage.landTerrain,
        entries.filter((_, i) => i % 2 === variant), name);
    }
  }

  function bladeGeometry(width, bend, serrated = false) {
    const vertices = [], indices = [];
    const steps = 12;
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const w = Math.sin(Math.PI * Math.pow(t, .68)) * width * (serrated && i % 2 ? .72 : 1);
      const rest = bend * t * t;
      vertices.push(-w, t, rest, 0, t, rest + w * .26, w, t, rest);
      if (i) {
        const j = i * 3;
        indices.push(j - 3, j, j - 2, j, j + 1, j - 2, j - 2, j + 1, j - 1, j + 1, j + 2, j - 1);
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  function jurassicRockFootprint(stage, x, z) {
    return stage.jurassicRocks.some(rock => rock.sy > .13
      && Math.hypot((x - rock.x) / rock.sx, (z - rock.z) / rock.sz) < .87);
  }

  function jurassicGlades(stage, material) {
    const ferns = [], random = randomFrom(67231);
    const shades = ['#446631', '#75894e', '#596e3d', '#63814a'].map(color);
    const groups = [[-3.7,-4.4], [4.75,-5.55], [-6.75,-5.75], [8.7,-9.9],
      [-4.9,3.3], [4.8,1.4], [-5.6,7.4], [8.3,6.9], [-8.2,.85], [1.7,7.65]];
    for (const [cx, cz] of groups) {
      for (let plant = 0; plant < 3; plant++) {
        const x = cx + (random() - .5) * 2.1, z = cz + (random() - .5) * 1.8;
        if (jurassicRockFootprint(stage, x, z)) continue;
        const y = terrainSurfaceHeight(x, z, 2) - .014;
        const size = .56 + random() * .62, heading = random() * TAU;
        for (let leaf = 0; leaf < 5; leaf++) {
          const spread = size * (.67 + random() * .38);
          ferns.push({ x, y, z, sx: spread, sy: spread * .88, sz: spread,
            yaw: heading + leaf * TAU / 5, tilt: (random() - .5) * .21,
            tint: shades[(leaf + plant) % shades.length] });
        }
      }
    }
    sectorInstances(stage, swampPlantGeometry(false, 8), material, ferns, 'Jurásico: grupos de helechos');
  }

  function groundCover(stage, index, random) {
    const palettes = [
      ['#28584c', '#57816a', '#79977a', '#986d55'], ['#426947', '#6c8b50', '#315039', '#a59a51'],
      ['#3d6c46', '#718550', '#526e42', '#c0a96e'], ['#637b7d', '#a69a79', '#b7aa88', '#8f8e79']
    ];
    const geometry = bladeGeometry(index === 0 ? .155 : .091, .48, index === 1);
    const material = new T.MeshStandardMaterial({ roughness: .89, side: T.DoubleSide });
    const entries = [], ferns = [];
    for (let i = 0; i < (index === 3 ? 115 : 218); i++) {
      const angle = random() * TAU;
      const distance = 3 + Math.pow(random(), 1.4) * 49;
      const x = Math.sin(angle) * distance, z = Math.cos(angle) * distance;
      if (Math.abs(x) < 4.1 && z > -13 && z < 1 && random() < .82) continue;
      const y = terrainHeight(x, z, index);
      const patchHeight = (index === 0 ? .44 : .32) + random() * (index === 3 ? .27 : 1.15);
      for (let j = 0; j < 5; j++) {
        const size = patchHeight * (.49 + random() * .63);
        const leaf = { x: x + (random() - .5) * .37, z: z + (random() - .5) * .37, y,
          sx: size, sz: size, sy: size, yaw: random() * TAU, tilt: (random() - .5) * .87,
          tint: color(palettes[index][(i + j) % 4]) };
        if (index !== 2) {
          entries.push(leaf);
          continue;
        }
        if (jurassicRockFootprint(stage, leaf.x, leaf.z)) continue;
        leaf.y = terrainSurfaceHeight(leaf.x, leaf.z, index) - .014;
        const path = Math.abs(x + 2.1 * Math.sin(z * .19) + .35);
        const clear = path < 1.65 || Math.hypot(x - 1.38, z + 3.3) < 2
          || Math.hypot(x - 5.6, z - 11.75) < 2.7;
        if (!clear && j < 4 && noise(x * .23 + 3, z * .26) > .43) {
          leaf.tilt *= .35;
          leaf.yaw = j * TAU / 4 + i * .77;
          ferns.push(leaf);
        } else if (j < 2) {
          leaf.sy *= clear ? .23 : .51;
          leaf.sx *= .63;
          entries.push(leaf);
        }
      }
    }
    const clock = { value: 0 };
    material.onBeforeCompile = shader => {
      shader.uniforms.cronosWind = clock;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float cronosWind;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          #ifdef USE_INSTANCING
            float wave = sin(cronosWind * 1.6 + instanceMatrix[3].x * .92 + instanceMatrix[3].z * .19);
            transformed.z += wave * position.y * position.y * .24;
            transformed.x += wave * position.y * .09;
          #endif
        `);
    };
    stage.ticks.push(time => { clock.value = time; });
    instances(stage, geometry, material, entries);
    if (index === 2) {
      sectorInstances(stage, swampPlantGeometry(false, 5), material, ferns, 'Jurásico: helechos');
      jurassicGlades(stage, material);
    }
  }

  function swampPlantGeometry(whorls, steps = whorls ? 5 : 8) {
    const positions = [], indices = [];
    function leaflet(base, tip, width) {
      const [x, y, z] = base, [tx, ty, tz] = tip;
      const sideX = tz - z, sideZ = x - tx;
      const length = Math.hypot(sideX, sideZ) || 1;
      const wx = sideX * width / length, wz = sideZ * width / length;
      const mx = x + (tx - x) * .43, my = y + (ty - y) * .49, mz = z + (tz - z) * .43;
      const i = positions.length / 3;
      positions.push(x, y, z, mx + wx, my, mz + wz, mx, my + width * .34, mz,
        mx - wx, my, mz - wz, tx, ty, tz);
      indices.push(i, i + 1, i + 2, i, i + 2, i + 3, i + 1, i + 4, i + 2, i + 2, i + 4, i + 3);
    }
    const stem = t => whorls ? [.028 * t * t, t, .035 * t * t]
      : [.025 * Math.sin(t * 2.1), .61 * Math.sin(t * 1.9), .18 * t + .78 * t * t];
    for (let i = 0; i < steps; i++) {
      const t = i / steps, next = (i + 1) / steps;
      const [x, y, z] = stem(t);
      const [tx, ty, tz] = stem(next);
      const w = (whorls ? .017 : .011) * (1 - t * .63);
      const j = positions.length / 3;
      positions.push(x - w,y,z, x + w,y,z, tx + w,ty,tz, tx - w,ty,tz,
        x,y,z - w, x,y,z + w, tx,ty,tz + w, tx,ty,tz - w);
      indices.push(j,j+1,j+2,j,j+2,j+3, j+4,j+5,j+6,j+4,j+6,j+7);
      if (i === 0) continue;
      const count = whorls ? 7 : 2;
      for (let leaf = 0; leaf < count; leaf++) {
        if (whorls) {
          const direction = leaf * TAU / count + i * .32;
          const reach = .19 * (1 - t * .63);
          leaflet([x,y,z], [x + Math.cos(direction) * reach,y + .05,z + Math.sin(direction) * reach], .013);
        } else {
          const reach = .34 * Math.pow(Math.sin(t * Math.PI), .58) * (1 - .42 * t);
          leaflet([x,y,z], [x + (leaf === 0 ? -reach : reach), y + .025, z + .13 - t * .027], .056 * (1 - t * .52));
        }
      }
    }
    if (!whorls) leaflet(stem(.86), stem(1.05), .024);
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return geometry;
  }

  function swampUnderstory(stage, random) {
    const clearings = [
      [0, 0, 2.8, 2.5], [-.2, -3.8, 2.35, 2.25], [-2, 8, 1.55, 1.25],
      [-5, -4.55, 1.65, .97], [6.75, 4.65, 1.75, 1.42]
    ];
    const inEllipse = (x, z, [cx, cz, sx, sz]) => Math.hypot((x - cx) / sx, (z - cz) / sz);
    const onRock = (x, z) => stage.swampRocks.some(rock =>
      Math.abs(x - rock.x) < rock.sx && Math.abs(z - rock.z) < rock.sz
      && inEllipse(x, z, [rock.x, rock.z, rock.sx, rock.sz]) < .89);
    const open = (x, z) => !clearings.some(area => inEllipse(x, z, area) < 1) && !onRock(x, z);
    const greens = ['#4c6839', '#63834f', '#799449', '#375238', '#72814a'].map(color);
    const ferns = [], reeds = [], litter = [];
    const clusters = [
      [-3.3,-8.6], [-8.6,-6.3], [-9.5,-9.5], [-3.8,-12.1], [1.4,-10.6],
      [6.7,-5.9], [6.4,-12.1], [3.05,-2.6], [-4.4,-1.8], [-5.8,3.2],
      [-6.6,5.1], [-8.2,10.2], [-2.3,6.6], [.3,10.8], [3.6,7],
      [9.2,6.3], [7.2,.2], [11.4,-.8], [-7.8,-.7]
    ];
    for (let i = 0; i < 68; i++) {
      const direction = random() * TAU, distance = 11 + random() * 41;
      clusters.push([Math.cos(direction) * distance, Math.sin(direction) * distance]);
    }
    for (const [px, pz] of clusters) {
      const members = Math.hypot(px, pz) > 16 ? 1 : 3;
      for (let i = 0; i < members; i++) {
        const x = px + (random() - .5) * 2.4, z = pz + (random() - .5) * 2.4;
        if (!open(x, z) || swampPools.some(pool => inEllipse(x, z, pool) < .86)) continue;
        const y = terrainSurfaceHeight(x, z, 1) - .012;
        const size = .49 + Math.pow(random(), 1.6) * 1.09;
        const start = random() * TAU;
        for (let leaf = 0; leaf < 4; leaf++) {
          const s = size * (.81 + random() * .37);
          ferns.push({ x, y, z, sx: s, sy: s, sz: s, yaw: start + leaf * 1.58 + random() * .39,
            tilt: (random() - .5) * .31, tint: greens[Math.floor(random() * greens.length)] });
        }
      }
    }
    for (const [px, pz, width, depth] of swampPools) {
      for (let group = 0; group < 5; group++) {
        const angle = random() * TAU;
        for (let i = 0; i < 4; i++) {
          const x = px + Math.cos(angle) * width * .94 + (random() - .5) * .72;
          const z = pz + Math.sin(angle) * depth * .96 + (random() - .5) * .48;
          if (!open(x, z)) continue;
          const size = .31 + random() * .63;
          reeds.push({ x, z, y: terrainSurfaceHeight(x, z, 1), sx: size, sy: size, sz: size,
            yaw: random() * TAU, tilt: (random() - .5) * .23, tint: greens[group % greens.length] });
        }
      }
    }
    const dryColors = ['#695441','#7f694b','#4c4931','#93815a'].map(color);
    for (let i = 0; i < 245; i++) {
      const direction = random() * TAU, distance = 1.4 + random() * 22;
      const x = Math.cos(direction) * distance, z = Math.sin(direction) * distance;
      if (onRock(x, z) || swampPools.some(pool => inEllipse(x, z, pool) < .98)) continue;
      const size = .025 + random() * .12;
      litter.push({ x, z, y: terrainSurfaceHeight(x, z, 1) + .012, sx: size, sy: size, sz: size * .45,
        yaw: random() * TAU, tint: dryColors[i % dryColors.length] });
    }
    const wind = { value: 0 };
    const leaves = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: .87 });
    leaves.onBeforeCompile = shader => {
      shader.uniforms.swampWind = wind;
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nuniform float swampWind;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          #ifdef USE_INSTANCING
            float wave = sin(swampWind * 1.19 + instanceMatrix[3].x * .57 + instanceMatrix[3].z * .34);
            transformed.x += wave * position.y * position.y * .072;
            transformed.z += wave * position.y * .034;
          #endif`);
    };
    sectorInstances(stage, swampPlantGeometry(false), leaves, ferns, 'Carbonífero: helechos');
    instances(stage, swampPlantGeometry(true), leaves, reeds, 'Carbonífero: tallos ribereños');
    const debris = new T.CircleGeometry(1, 5);
    debris.rotateX(-Math.PI / 2);
    instances(stage, debris, new T.MeshStandardMaterial({ roughness: .98 }), litter, 'Carbonífero: hojarasca');
    stage.ticks.push(time => { wind.value = time; });
  }

  function ambientGeometry(kind) {
    const asset = window.cronosAmbientMeshes?.[kind];
    if (!asset) return null;
    const bytes = value => Uint8Array.from(atob(value), char => char.charCodeAt(0)).buffer;
    const positions = Float32Array.from(new Int16Array(bytes(asset.vertices)), value => value / 10000);
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.BufferAttribute(positions, 3));
    geometry.setIndex(new T.BufferAttribute(new Uint16Array(bytes(asset.triangles)), 1));
    geometry.computeVertexNormals();
    return geometry;
  }

  function cambrianReef(stage, random) {
    const anchors = [
      [-5.4,-5.7], [-8.1,-10.4], [6.1,-5.7], [8.0,-10.1],
      [-6.7,3.3], [6.6,4.5], [-3.8,8.0], [3.4,9.0], [1.1,-15.6], [-4.2,-15.5]
    ];
    const ledges = [], colonies = [];
    for (const [x,z] of anchors) {
      for (let j=0; j<5; j++) {
        const px = x+(random()-.5)*3.2, pz = z+(random()-.5)*2.5;
        const width = .32 + random()*.95;
        ledges.push({ x:px, z:pz, y:terrainHeight(px,pz,0)+.025,
          sx:width, sy:width*(.19+random()*.13), sz:width*(.66+random()*.37),
          yaw:random()*TAU, tilt:(random()-.5)*.27, tint:color(['#747160','#5e5b4f','#536458'][j%3]) });
      }
      for (let j=0; j<3; j++) {
        const px = x + (random()-.5)*2.6, pz = z + (random()-.5)*2.35;
        const height = .37 + random()*.43;
        colonies.push({ x:px, z:pz, y:terrainHeight(px,pz,0)-.04,
          sx:height, sy:height, sz:height, yaw:random()*TAU, tilt:(random()-.5)*.15,
          tint:color(['#b58761','#946346','#816b5b','#ae9066'][j]) });
      }
    }
    const rock = new T.IcosahedronGeometry(1, 2);
    const points = rock.attributes.position;
    for (let i=0;i<points.count;i++) {
      const x = points.getX(i), y = points.getY(i), z = points.getZ(i);
      const warp = .81 + .37*noise(x*4 + y*3, z*4 - y*2);
      points.setXYZ(i, x*warp, y*warp*.82 + Math.round(y*warp*5)*.036, z*warp);
    }
    rock.computeVertexNormals();
    placeCambrianRocks(ledges, rockMoves.ledges);
    groundShadows(stage, ledges);
    instances(stage, rock, cambrianStone(.98, true), ledges, 'Cámbrico: lajas');
    const sponge = ambientGeometry('vauxia');
    if (!sponge) return;
    const tissue = new T.MeshStandardMaterial({ roughness:.96 });
    tissue.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vSponge;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSponge = position;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vSponge;
          ${noiseGLSL}`)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float pores = smoothstep(.57, .81, nf(vSponge * 145.0));
          float mottling = nf(vSponge * 12.0);
          diffuseColor.rgb *= .67 + mottling * .49 - pores * .40;
        `);
    };
    instances(stage, sponge, tissue, colonies);
  }



  function seabedLife(stage, random) {
    const spongeEntries = [], openingEntries = [], gravel = [];
    for (let i = 0; i < 165; i++) {
      const x = (random() - .5) * 54, z = -2 - random() * 38;
      const y = terrainHeight(x, z, 0);
      if (i % 3 === 0 && (Math.abs(x) > 4 || z < -12)) {
        const palette = ['#735a45', '#86694d', '#52695a', '#957b60'];
        const height = .15 + Math.pow(random(), 2) * .62, width = height * .26;
        const stem = { x, y: y + height*.48, z, sx: width, sy: height, sz: width, yaw: 0, tilt: 0 };
        spongeEntries.push({ ...stem, tint: color(palette[i % palette.length]) });
        openingEntries.push({ ...stem, y: y + height*.97, sx: width*.65, sy: .006, sz: width*.65, tint: color('#302e29') });
      }
      for (let j = 0; j < 6; j++) {
        const px = x + (random()-.5)*3, pz = z + (random()-.5)*3;
        const size = .017 + Math.pow(random(), 2) * .13;
        gravel.push({ x:px, z:pz, y:terrainHeight(px,pz,0), sx:size, sy:size*.43, sz:size*.78,
          yaw:random()*TAU, tilt:random()*.25, tint:color(i%2 ? '#7d705b' : '#53645e') });
      }
    }
    const sponge = new T.CylinderGeometry(.72, .30, 1, 10, 5);
    const vertices = sponge.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
      const x = vertices.getX(i), y = vertices.getY(i), z = vertices.getZ(i);
      const shape = .93 + .12 * noise(x*5+y*4, z*5+y*4);
      vertices.setXYZ(i,x*shape+.16*y*y,y,z*shape);
    }
    sponge.computeVertexNormals();
    instances(stage, sponge, new T.MeshStandardMaterial({roughness:.94}), spongeEntries);
    instances(stage, new T.SphereGeometry(1,8,5), new T.MeshStandardMaterial({roughness:1}), openingEntries);
    instances(stage, new T.IcosahedronGeometry(1,0), new T.MeshStandardMaterial({roughness:.94}), gravel);
  }

  function jurassicForest(stage, trees, fallback) {
    const loader = stage.scene.systems['cronos-models'];
    loader.load('araucaria').then(({ scene }) => {
      if (stage.removed) return;
      const levels = ['cerca', 'media', 'lejos'].map(name => scene.getObjectByName('Araucaria_' + name));
      if (levels.some(level => !level?.isMesh)) throw new Error('Faltan las mallas de la araucaria.');
      const clock = { value: 0 };
      const material = levels[0].material.clone();
      material.map = material.map?.clone();
      material.normalMap = material.normalMap?.clone();
      material.onBeforeCompile = shader => {
        shader.uniforms.jurassicBreeze = clock;
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float jurassicBreeze;')
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            #ifdef USE_INSTANCING
              float crown = smoothstep(.43, 1.0, position.y);
              float gust = sin(jurassicBreeze*.82 + dot(instanceMatrix[3].xz,vec2(.17,.23)));
              transformed.x += crown * gust * .013;
              transformed.z += crown * sin(jurassicBreeze*.63 + instanceMatrix[3].z*.31) * .008;
            #endif
          `);
      };
      const entries = [[], [], []];
      for (const tree of trees) {
        const distance = Math.hypot(tree.x, tree.z);
        entries[distance < 22 ? 0 : distance < 41 ? 1 : 2].push(tree);
      }
      levels.forEach((level, i) => {
        if (entries[i].length) sectorInstances(stage, level.geometry.clone(), material, entries[i], level.name);
      });
      const shadows = entries[0].map(tree => ({ ...tree, x: tree.x + tree.sy * .2, z: tree.z + tree.sy * .26,
        sx: tree.sx * .38, sz: tree.sz * .45, shade: .24 }));
      groundShadows(stage, shadows, 2);
      fallback.visible = false;
      stage.ticks.push(time => { clock.value = time; });
    }).catch(error => console.warn('CRONOS no pudo cargar la araucaria:', error));
  }

  function swampForeground(stage, entries, fallback) {
    stage.scene.systems['cronos-models'].load('lepidodendron').then(({scene}) => {
      if (stage.removed) return;
      const source = scene.getObjectByProperty('isMesh', true);
      if (!source) throw new Error('Falta la malla de Lepidodendron.');
      scene.updateMatrixWorld(true);
      const geometry = source.geometry.clone();
      geometry.morphAttributes = {};
      geometry.applyMatrix4(source.matrixWorld);
      const material = source.material.clone();
      material.map = material.map?.clone() ?? null;
      material.normalMap = material.normalMap?.clone() ?? null;
      const breeze = {value:0};
      material.onBeforeCompile = shader => {
        shader.uniforms.swampCrownWind = breeze;
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nuniform float swampCrownWind;')
          .replace('#include <begin_vertex>', `#include <begin_vertex>
            #ifdef USE_INSTANCING
              float crown = smoothstep(.52, 1.0, position.y);
              float burst = sin(swampCrownWind*.84 + dot(instanceMatrix[3].xz,vec2(.29,.17)));
              transformed.x += crown * burst * .011;
              transformed.z += crown * burst * .006;
            #endif`);
      };
      sectorInstances(stage, geometry, material, entries, 'Carbonífero: licopodios próximos');
      fallback.visible = false;
      stage.ticks.push(time=>{breeze.value=time;});
    }).catch(error => console.warn('CRONOS no pudo cargar el dosel de licopodios:', error));
  }

  function trees(stage, index, random) {
    const jungle = index === 1;
    const trunk = new T.CylinderGeometry(.48, .83, 1, 8);
    const trunks = [], canopies = [], distantCanopies = [], conifers = [];
    const closeTrunks = [], closeCrowns = [], lycopsids = [];
    const barks = (jungle ? ['#574d32', '#3c4936'] : ['#554b3b', '#665645']).map(color);
    const greens = (jungle ? ['#3e5d3a', '#557344', '#668351'] : ['#254c3c', '#42624b', '#58764d']).map(color);
    const placements = [[-7.1,-7.7], [7.5,-10.8], [-8.5,-17.5], [11.3,-15.2]];
    for (let i = 0; i < (jungle ? 80 : 66); i++) {
      const angle = random() * TAU;
      const radius = 13 + random() * (jungle ? 47 : 56);
      const x = Math.cos(angle) * radius, z = Math.sin(angle) * radius;
      if (Math.abs(x) > 6.4 || z < -23 || z > 2) placements.push([x, z]);
    }
    placements.forEach(([x, z], i) => {
      const y = terrainHeight(x, z, index);
      const height = (jungle ? 4.9 : 4.6) + random() * 7.4;
      const width = height * (.031 + random() * .03);
      const tilt = (random() - .5) * .12;
      const detailed = jungle && i < 4;
      const stems = detailed ? closeTrunks : trunks;
      stems.push({ x, z, y: y + height * .46, sx: width, sy: height * .92, sz: width, tilt,
        tint: barks[i % barks.length] });
      if (jungle) {
        const near = Math.hypot(x, z) < 27;
        const crown = detailed ? closeCrowns : near ? canopies : distantCanopies;
        if (detailed) lycopsids.push({x,z,y:terrainSurfaceHeight(x,z,1)-.13,
          sx:height*.93,sy:height,sz:height*.90,tilt:tilt*.27,yaw:i*1.89,tint:color('#e5e9d2')});
        const count = near ? 11 : 7;
        const spread = .89 + height * .1;
        for (let j = 0; j < count; j++) {
          const a = j * TAU / count + random() * .34;
          const t = spread * (1.05 + random() * .53);
          crown.push({ x, z, y: y + height * .909 - .09 * (j % 3), sx: t * 1.04, sy: t * .62, sz: t,
            yaw: a, tilt: (random() - .5) * .53, tint: greens[j % 3] });
        }
      } else {
        for (let j = 0; j < 5; j++) {
          const t = (1 - j * .16) * height * .25;
          const yaw = random() * TAU;
          canopies.push({ x, z, y: y + height * (.38 + j * .13), sx: t, sy: height * .42, sz: t,
            yaw, tilt, tint: greens[(i + j) % 3] });
          if (j === 0) {
            conifers.push({ x, z, y: jurassicBase(x, z, height * .087) - .12, sx: height * (.71 + .12 * (i % 4) / 3),
              sy: height, sz: height * .85, yaw, tilt: tilt * .39,
              tint: color(['#e9e5cd', '#e5efd4', '#eceadb', '#f7e2bc'][i % 4]) });
          }
        }
      }
    });
    const bark = jungle ? grainTexture(1) : null;
    bark?.repeat.set(2, 5);
    const fallback = new T.Group();
    stage.group.add(fallback);
    const barkMaterial = new T.MeshStandardMaterial({
      map: bark, bumpMap: bark, bumpScale: .13, roughness: .94, flatShading: !jungle
    });
    instances(jungle ? stage : {group:fallback}, trunk, barkMaterial, trunks);
    const foliage = new T.MeshStandardMaterial({ roughness: .92, side: T.DoubleSide, flatShading: !jungle });
    if (jungle) {
      const frond = swampPlantGeometry(false, 7);
      instances({group:fallback},trunk,barkMaterial,closeTrunks);
      sectorInstances({group:fallback},frond,foliage,closeCrowns,'Carbonífero: copas de respaldo');
      sectorInstances(stage, frond, foliage, canopies, 'Carbonífero: copas de helechos');
      sectorInstances(stage, swampPlantGeometry(false, 4), foliage, distantCanopies, 'Carbonífero: dosel lejano');
      swampForeground(stage,lycopsids,fallback);
    } else {
      instances({ group: fallback }, new T.ConeGeometry(1, 1, 10), foliage, canopies);
      jurassicForest(stage, conifers, fallback);
    }
  }

  function steppeDetails(stage) {
    const random = randomFrom(98874);
    const loader = stage.scene.systems['cronos-models'];
    const rockSites = [[-6.7,-3.4,.97],[3.4,-4.6,.60],[9.2,-5.8,1.46],[11.3,-.4,1.20],
      [9.8,6.9,.92],[-2.3,4.2,.64],[-7.8,5.8,1.22],[-12.7,7.1,1.38],[-11.9,-10,.95],[-4.6,-16,1.38],
      [8.7,-15.4,1.53],[-2,15.2,1.26],[5.1,12.6,1.13],[14.2,12,1.37],[-14.1,-2.2,.87]];
    const grassSites = [];
    for (let i = 0; i < 168; i++) {
      const direction = random() * TAU, radius = 2.2 + Math.pow(random(), 1.36) * 34;
      grassSites.push([Math.sin(direction)*radius,Math.cos(direction)*radius,.22+Math.pow(random(),1.8)*.34]);
    }
    function placements(sites, grass) {
      const variation = randomFrom(grass ? 86151 : 73419);
      const animals = [...stage.scene.querySelectorAll('[cronos-pleistocene-route]')]
        .map(el => el.components['cronos-pleistocene-route']).filter(route => route?.center);
      const entries = [];
      for (const [x,z,size] of sites) {
        const distance = Math.hypot(x,z);
        if (distance < 2.1 || (grass && steppeExposure(x,z) < .67)) continue;
        const nearPath = animals.some(({ center, data }) =>
          Math.hypot(Math.max(0,Math.abs(x-center.x)-data.width), Math.max(0,Math.abs(z-center.z)-data.depth))
            < (grass ? .82 : 2.55) + size*.83);
        if (nearPath) continue;
        const radius = grass ? .10 : size*.75;
        const onStone = stage.steppeRocks.some(rock => Math.hypot((x-rock.x)/(rock.sx+radius),
          (z-rock.z)/(rock.sz+radius)) < (grass ? .70 : .80));
        if (onStone) continue;
        const ground = terrainSurfaceHeight(x,z,3);
        const lower = Math.min(ground, terrainSurfaceHeight(x-radius,z,3), terrainSurfaceHeight(x+radius,z,3),
          terrainSurfaceHeight(x,z-radius,3),terrainSurfaceHeight(x,z+radius,3));
        entries.push({x,z,y:grass ? ground-.026 : .49*ground+.51*lower-.13*size,
          sx:size*(.81+variation()*.29),sy:size,sz:size*(.82+variation()*.31),yaw:variation()*TAU,
          tilt:grass?(variation()-.5)*.18:0,tint:color(grass ? '#eee3ce' : '#e4ebee')});
      }
      return entries;
    }
    function show(kind, grass) {
      loader.load(kind).then(({scene}) => {
        if (stage.removed) return;
        const near = scene.getObjectByName(kind+'_near'), far = scene.getObjectByName(kind+'_far');
        if (!near?.isMesh || !far?.isMesh) throw new Error('Faltan los niveles de detalle.');
        const material = near.material.clone();
        material.map = material.map?.clone() ?? null;
        material.normalMap = material.normalMap?.clone() ?? null;
        if (grass) {
          const time = {value:0};
          material.onBeforeCompile = shader => {
            shader.uniforms.steppeWind = time;
            shader.vertexShader = shader.vertexShader
              .replace('#include <common>', '#include <common>\nuniform float steppeWind;')
              .replace('#include <begin_vertex>', `#include <begin_vertex>
                #ifdef USE_INSTANCING
                  float gust = sin(steppeWind*1.34 + dot(instanceMatrix[3].xz,vec2(.29,.47)));
                  float stem = position.y*position.y;
                  transformed.x += stem*(.07+gust*.094);
                  transformed.z += stem*gust*.045;
                #endif`);
          };
          stage.ticks.push(t => {time.value=t;});
        }
        const entries=placements(grass ? grassSites : rockSites, grass);
        const limit=grass ? 12 : 15;
        const name=grass ? 'Pleistoceno: matas' : 'Pleistoceno: bloques nevados';
        const close=entries.filter(e=>Math.hypot(e.x,e.z)<limit);
        const distant=entries.filter(e=>Math.hypot(e.x,e.z)>=limit);
        if(close.length) sectorInstances(stage,near.geometry.clone(),material,close,name);
        if(distant.length) sectorInstances(stage,far.geometry.clone(),material,distant,name);
        if (!grass && close.length) groundShadows(stage,close.map(e=>({...e,shade:.27})),3);
      }).catch(error => console.warn('CRONOS no pudo cargar '+kind+':',error));
    }
    show('snow-rock',false);
    show('steppe-grass',true);
  }

  function particles(stage, biome, index, random) {
    const count = [800, 330, 250, 630][index];
    const vertices = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      vertices[i * 3] = (random() - .5) * 90;
      vertices[i * 3 + 1] = random() * 20;
      vertices[i * 3 + 2] = (random() - .61) * 96;
      sizes[i] = .22 + random();
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.BufferAttribute(vertices, 3));
    geometry.setAttribute('seed', new T.BufferAttribute(sizes, 1));
    const uniforms = {
      time: { value: 0 }, tint: { value: color(biome.dust) }, weather: { value: index },
      ratio: { value: Math.min(window.devicePixelRatio || 1, 2) }
    };
    const material = new T.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false,
      vertexShader: `
        attribute float seed;
        uniform float time, weather, ratio;
        varying float opacity;
        void main() {
          vec3 p = position;
          float snow = step(2.5, weather);
          p.x = mod(p.x+45.0 + time*(.48+snow*2.1)*(seed+.38), 90.0)-45.0;
          p.y = mod(p.y + (1.0-2.0*snow)*time*(.18 + snow*.73)*(seed+.71)+.4,20.0);
          p.z += cos(time*.78 + seed*43.0)*(.19 + snow*.52);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_PointSize = clamp((19.0+snow*20.0)*seed*ratio / max(1.0,-mv.z), 1.0, 7.0*ratio);
          gl_Position = projectionMatrix * mv;
          opacity = (1.0-smoothstep(19.0,56.0,length(mv.xyz))) * smoothstep(0.0,1.8,p.y);
        }`,
      fragmentShader: `
        uniform vec3 tint;
        varying float opacity;
        void main() {
          float r = length(gl_PointCoord - .5)*2.0;
          float a = (1.0 - smoothstep(.04,1.0,r))*opacity*.63;
          if (a < .012) discard;
          gl_FragColor = vec4(tint,a);
          #include <colorspace_fragment>
        }`
    });
    const field = new T.Points(geometry, material);
    field.name = 'Partículas ambientales';
    field.frustumCulled = false;
    stage.group.add(field);
    stage.ticks.push(t => { uniforms.time.value = t; });
  }

  function rays(stage, biome, index) {
    const uniforms = {
      time: { value: 0 }, tint: { value: color(biome.light) },
      strength: { value: index === 1 ? .064 : .12 }
    };
    const material = new T.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
      vertexShader: `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0);
        }`,
      fragmentShader: `
        varying vec2 vUv;
        uniform float time, strength;
        uniform vec3 tint;
        void main() {
          float u = vUv.x - .5 + (1.0-vUv.y)*.13;
          float ribbon = 1.0-smoothstep(.02,.46,abs(u)*(1.34+vUv.y));
          float envelope = smoothstep(.0,.41,vUv.y)*(1.0-smoothstep(.88,1.0,vUv.y));
          float pulse = .82 + .11 * sin(time*1.35 + vUv.y*17.0) + .06*cos(time*2.0+u*12.0);
          gl_FragColor = vec4(tint, ribbon*envelope*pulse*strength);
          #include <colorspace_fragment>
        }`
    });
    const geometry = new T.PlaneGeometry(4.6, 22);
    for (let i = 0; i < 7; i++) {
      const ray = new T.Mesh(geometry, material);
      ray.position.set(-12.7 + i * 4.14, 8.3 + .37 * (i % 3), -15.5 - (i % 3) * 7);
      ray.rotation.set(.09, -.28 + i * .067, -.26 + i * .024);
      ray.scale.x = .68 + .16 * (i % 4);
      stage.group.add(ray);
    }
    stage.ticks.push(t => { uniforms.time.value = t; });
  }

  function swampWater(stage, biome) {
    const geometry = new T.CircleGeometry(1, 52);
    geometry.rotateX(-Math.PI / 2);
    const uniforms = {
      time: { value: 0 }, tint: { value: color(biome.fog) },
      startFog: { value: biome.near }, endFog: { value: biome.far }
    };
    const material = new T.ShaderMaterial({
      uniforms, transparent: true, depthWrite: false,
      vertexShader: `
        varying vec2 p;
        varying vec3 water;
        void main() {
          p = uv;
          water = (modelMatrix * vec4(position,1.0)).xyz;
          gl_Position = projectionMatrix * viewMatrix * vec4(water,1.0);
        }
      `,
      fragmentShader: `
        uniform float time, startFog, endFog;
        uniform vec3 tint;
        varying vec2 p;
        varying vec3 water;
        ${noiseGLSL}
        void main() {
          vec2 q = 2.0 * p - 1.0;
          float a = atan(q.y,q.x);
          float rim = length(q) + .079 * (nf(vec3(water.xz * 1.86, 4.7)) - .46)
            + .025 * cos(a*4.0) + .032 * sin(a*7.0+.28);
          float edge = 1.0 - smoothstep(.77,.995,rim);
          if (edge < .011) discard;
          vec2 wind = water.xz;
          float rippleA = sin(dot(wind,vec2(3.2,6.1)) - time*.84 + .8*sin(wind.y*1.4));
          float rippleB = sin(dot(wind,vec2(-4.5,2.8)) + time*.71);
          vec3 normal = normalize(vec3(.019*rippleA+.012*rippleB, 1.0, .021*rippleA-.017*rippleB));
          vec3 viewRay = cameraPosition - water;
          vec3 viewDir = normalize(viewRay);
          float reflection = pow(1.0 - clamp(dot(viewDir,normal),0.0,1.0), 3.2);
          vec2 mirror = wind + reflect(-viewDir, normal).xz * 3.3;
          float canopy = nf(vec3(mirror * vec2(.9,.61), 9.1));
          vec3 sky = mix(vec3(.065,.110,.069), vec3(.264,.330,.239), smoothstep(.28,.76,canopy));
          vec3 bottom = mix(vec3(.033,.045,.029),vec3(.057,.068,.041),1.0-edge);
          vec3 c = mix(bottom, sky, .15 + .75*reflection);
          c += vec3(.015,.020,.012) * rippleB * reflection;
          c = mix(c,tint,smoothstep(startFog,endFog,length(viewRay)));
          gl_FragColor = vec4(c,edge*(.75+.19*reflection));
          #include <colorspace_fragment>
        }`
    });
    for (const [x,z,w,h] of swampPools) {
      const mesh = new T.Mesh(geometry, material);
      mesh.position.set(x, terrainSurfaceHeight(x,z,1)+.052, z);
      mesh.scale.set(w, 1, h);
      mesh.name = 'Carbonífero: poza';
      stage.group.add(mesh);
    }
    stage.ticks.push(t => { uniforms.time.value = t; });
  }

  function lit(stage, skyColor, groundColor, sunColor, strength, position, fillColor) {
    const hemi = new T.HemisphereLight(skyColor, groundColor, 1.46);
    const sun = new T.DirectionalLight(sunColor, strength);
    const fill = new T.DirectionalLight(fillColor, .64);
    sun.position.set(...position);
    fill.position.set(7, 4, 8);
    stage.group.add(hemi, sun, fill);
  }

  function period(stage, index) {
    const biome = biomes[index];
    const random = randomFrom(4823 + index * 1301);
    stage.scene.setAttribute('fog', { type: 'linear', color: biome.fog, near: biome.near, far: biome.far });
    sky(stage, biome);
    landscapeSurface(stage, biome, index);
    scatterRocks(stage, biome, index, random);
    if (index !== 0) ridges(stage, biome, index, random);
    if (index === 0) {
      seabedLife(stage, random);
      cambrianReef(stage, randomFrom(83072));
    } else if (index === 1) {
      swampUnderstory(stage, randomFrom(53276));
    } else if (index === 2) {
      groundCover(stage, index, random);
    } else {
      steppeDetails(stage);
    }
    if (index === 1 || index === 2) trees(stage, index, random);
    if (index === 1) swampWater(stage, biome);
    if (index === 0 || index === 1) rays(stage, biome, index);
    particles(stage, biome, index, random);
    const lights = [
      ['#a8dfdc', '#536a63', '#b7f4e4', 2.35, [-5,9,-4], '#ecd0a1'],
      ['#c8d7bb', '#786c56', '#ffe5b2', 2.16, [-6,9,-8], '#b7d1c4'],
      ['#afcbd8', '#625542', '#ffe0a1', 2.75, [-7,9,-9], '#e1eed8'],
      ['#d0deed', '#8b8171', '#ffead1', 2.19, [-8,10,-7], '#c4d7ec']
    ];
    lit(stage, ...lights[index]);
    if (index === 0) {
      const seabedBounce = new T.DirectionalLight('#bddbc6', .42);
      seabedBounce.position.set(0, -2, 6);
      stage.group.add(seabedBounce);
    }
  }

  function station(stage) {
    const palette = { sky: 4, zenith: '#080e1d', horizon: '#23364c', low: '#090f1d', light: '#e0edef' };
    stage.scene.setAttribute('fog', { type: 'linear', color: '#111d2c', near: 27, far: 111 });
    sky(stage, palette);
    const group = stage.group;
    const brushed = grainTexture(4);
    brushed.repeat.set(2.3,.72);
    const metal = new T.MeshStandardMaterial({
      color: '#263a44', map: brushed, bumpMap: brushed, bumpScale: .026, roughness: .49, metalness: .38
    });
    const trim = new T.MeshStandardMaterial({
      color: '#526b79', map: brushed, bumpMap: brushed, bumpScale: .012, roughness: .43, metalness: .43
    });
    const deck = metal.clone();
    deck.color.set('#38505c');
    deck.roughness = .64;
    deck.onBeforeCompile = shader => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>','#include <common>\nvarying vec3 deckPoint;')
        .replace('#include <begin_vertex>','#include <begin_vertex>\ndeckPoint = (modelMatrix * vec4(position,1.0)).xyz;');
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>',`#include <common>
          varying vec3 deckPoint;
          ${noiseGLSL}`)
        .replace('#include <color_fragment>',`#include <color_fragment>
          vec2 d = deckPoint.xz+vec2(0.0,3.0);
          float radius = length(d);
          float sector = atan(d.y,d.x)*3.81972;
          float panel = nf(vec3(floor(sector), floor(radius*.65), 3.8));
          float seam = 1.0-smoothstep(.013,.039,abs(fract(radius*.65)-.5));
          float radial = (1.0-smoothstep(.009,.027,abs(fract(sector)-.5))) * smoothstep(.8,3.1,radius);
          float abrasion = nf(vec3(d*vec2(4.0,11.0),7.9));
          float upper = smoothstep(-.16,-.01,deckPoint.y);
          diffuseColor.rgb *= .66 + .37*panel + .23*abrasion - upper*.28*max(seam,radial);
        `);
    };
    const light = new T.MeshBasicMaterial({ color: '#88f3d9' });
    const subdued = new T.MeshBasicMaterial({ color: '#2b6f71' });
    const mark = (geometry, material, x, y, z) => {
      const mesh = new T.Mesh(geometry, material);
      mesh.position.set(x,y,z);
      group.add(mesh);
      return mesh;
    };
    mark(new T.CylinderGeometry(16,16,.26,100), metal, 0,-.22,-3);
    mark(new T.CylinderGeometry(8.2,8.3,.26,90), trim, 0,-.16,-3);
    mark(new T.CylinderGeometry(7.84,7.84,.24,90), deck, 0,-.13,-3);
    const guide = new T.MeshBasicMaterial({color:'#4ba39b'});
    const strip = new T.BoxGeometry(.035,.008,.68);
    for (const side of [-1,1]) {
      for (let i=0;i<6;i++) mark(strip,guide,side*1.38,-.003,-2.18-i*.83);
    }
    for (const [radius, thickness, material] of [[7.98,.028,light],[8.18,.055,subdued],[12.2,.025,subdued],[15.6,.032,trim]]) {
      mark(new T.TorusGeometry(radius,thickness,5,115), material, 0,-.004,-3).rotation.x = Math.PI/2;
    }
    for (const [radius, y] of [[15.2,6.9],[13.1,7.9],[10.1,9.0]]) {
      mark(new T.TorusGeometry(radius,.28,7,100), trim, 0,y,-3).rotation.x = Math.PI/2;
    }
    const column = new T.BoxGeometry(.48,7.4,.74);
    const lamp = new T.BoxGeometry(.17,4.25,.16);
    const rail = new T.BoxGeometry(2.66,.13,.38);
    for (let i = 0; i < 24; i++) {
      const a = i * TAU / 24;
      const x = Math.sin(a)*14.7, z = -3 + Math.cos(a)*14.7;
      mark(column, metal, x, 3.55, z).rotation.y = a;
      mark(lamp, i % 3 === 0 ? light : subdued, x*.976, 3.59, -3+(z+3)*.976).rotation.y = a;
      mark(rail, trim, Math.sin(a+.13)*14.5, 1.14, -3+Math.cos(a+.13)*14.5).rotation.y = a+.13;
    }
    mark(new T.BoxGeometry(6.6,.26,2.25), trim, 0,.12,-9.35);
    mark(new T.BoxGeometry(5.93,.045,.08), light, 0,.262,-8.22);
    const portal = new T.Group();
    portal.position.set(0,2.9,-9.26);
    group.add(portal);
    for (const [radius, thickness, material, depth] of [
      [2.62,.23,metal,-.13], [2.57,.10,trim,.12], [2.4,.044,light,.16], [2.74,.033,subdued,.02]
    ]) {
      const ring = new T.Mesh(new T.TorusGeometry(radius,thickness,12,100), material);
      ring.position.z = depth;
      portal.add(ring);
    }
    const ribs = new T.Group();
    const ribGeometry = new T.BoxGeometry(.17,.37,.38);
    for (let i = 0; i < 36; i++) {
      const a = i * TAU / 36;
      const mesh = new T.Mesh(ribGeometry, i % 6 === 0 ? light : trim);
      mesh.position.set(Math.sin(a)*2.69, Math.cos(a)*2.69, -.013);
      mesh.rotation.z = -a;
      ribs.add(mesh);
    }
    portal.add(ribs);
    const uniforms = { time: { value: 0 } };
    const gate = new T.Mesh(new T.PlaneGeometry(5.5,5.5), new T.ShaderMaterial({
      uniforms, side: T.DoubleSide, transparent: true, depthWrite: false,
      vertexShader: `
        varying vec2 p;
        void main(){p=uv*2.0-1.0;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
      `,
      fragmentShader: `
        uniform float time;
        varying vec2 p;
        ${noiseGLSL}
        void main() {
          float r=length(p);
          float a=atan(p.y,p.x);
          float wave=clouds(vec3(p*4.9,time*.18));
          float curl=.5+.5*sin(a*10.0+r*21.0-time*1.77+wave*4.0);
          float corona=exp(-abs(r-.872)*24.0)*(.75+.25*curl);
          float filaments=pow(curl,4.0)*wave*pow(r,2.3);
          float aperture=1.0-smoothstep(.855,.96,r);
          float alpha=aperture*(.39 + .46*wave + .12*filaments)+corona*.23;
          if(alpha<.007) discard;
          vec3 c=mix(vec3(.014,.067,.088), vec3(.21,.79,.60), corona*.86+filaments*.31+wave*.19);
          gl_FragColor=vec4(c,alpha);
          #include <colorspace_fragment>
        }`
    }));
    gate.position.z = .08;
    portal.add(gate);
    const glow = new T.PointLight('#79e8d5', 17, 15, 1.35);
    glow.position.set(0,2.5,-6.8);
    group.add(glow);
    lit(stage, '#9bbbcf','#364f5c','#a6d8df',2.2,[2,6,2],'#a0c9dc');
    stage.ticks.push(t => { uniforms.time.value = t; ribs.rotation.z = t*.102; glow.intensity = 17 + 2*Math.sin(t*1.7); });
  }

  function release(group) {
    const geometries = new Set(), materials = new Set(), textures = new Set();
    group.traverse(object => {
      if (object.geometry) geometries.add(object.geometry);
      if (object.material) materials.add(object.material);
      if (object.isInstancedMesh) object.dispose();
    });
    for (const material of materials) {
      if (material.map) textures.add(material.map);
      if (material.bumpMap) textures.add(material.bumpMap);
      if (material.normalMap) textures.add(material.normalMap);
      material.dispose();
    }
    for (const geometry of geometries) geometry.dispose();
    for (const texture of textures) texture.dispose();
  }

  // Paths position the animated models without baking the terrain into their Blender clips.
  AFRAME.registerComponent('cronos-cambrian-life', {
    init() {
      const world = this.el.parentElement;
      const primary = kind => world.querySelector('[data-organism="' + kind + '"]');
      const curve = points => new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)), true);
      const orbit = (x, y, z, radius) => curve([
        [x, y, z], [x + radius, y + .12, z - radius*.62],
        [x + radius*.25, y - .04, z - radius*1.48], [x - radius*.86, y, z - radius*.74]
      ]);
      const extra = (kind, scale, phase) => {
        const root = document.createElement('a-entity');
        const model = document.createElement('a-entity');
        model.setAttribute('scale', { x: scale, y: scale, z: scale });
        model.setAttribute('cronos-cambrian-model', { kind, phase });
        root.appendChild(model);
        this.el.appendChild(root);
        return root;
      };
      const localRoute = (kind, period, radius, ground) => {
        const actor = primary(kind);
        const { x, y, z } = actor.getAttribute('position');
        return { actor, period, ground, path: orbit(x, y, z, radius) };
      };
      this.routes = [
        { actor: primary('trilobite'), period: 29, ground: true, path: curve([
          [-.22, 0, -4.87], [1.12, 0, -5.1], [1.95, 0, -6.0], [.55, 0, -6.72], [-1.3, 0, -5.85]
        ]) },
        { actor: primary('anomalocaris'), period: 51, ground: false, path: curve([
          [3.2, 2.35, -6.4], [-.42, 2.4, -7.45], [-4.75, 2.3, -5.72], [-6.8, 2.05, -2.15],
          [-7.2, 2.32, 1.7], [-4.9, 2.76, 5.8], [-.5, 2.54, 7.5], [4.0, 2.08, 6.38],
          [6.75, 1.95, 3.14], [7.42, 2.36, -.88], [6.0, 2.62, -4.05]
        ]) },
        localRoute('hallucigenia', 29, .66, true),
        localRoute('wiwaxia', 42, .54, true),
        localRoute('marrella', 23, 1.05, false)
      ];
      for (const [kind, x, y, z, size, radius] of [
        ['hallucigenia', -3.75, 0, -1.55, .59, .53],
        ['hallucigenia', 5.25, 0, -1.6, .58, .51],
        ['wiwaxia', -5.95, 0, 1.8, .67, .40],
        ['wiwaxia', 2.45, 0, 6.1, .62, .37],
        ['marrella', -5.8, 1.01, 1.9, .69, 1.05],
        ['marrella', 2.1, .85, 5.6, .65, 1.04],
        ['marrella', 3.5, .94, -8.4, .61, .90]
      ]) {
        const ground = kind !== 'marrella';
        const id = this.routes.length;
        this.routes.push({ actor: extra(kind, size, id/12), period: ground ? 25 + id : 20,
          phase: id/12, ground, path: orbit(x, y, z, radius) });
      }
      this.predator = primary('anomalocaris');
      this.shoal = [
        { actor: primary('isoxys'), spacing: [0, 0, 0] },
        { actor: extra('isoxys', .46, .20), spacing: [.46, -.18, .43] },
        { actor: extra('isoxys', .39, .40), spacing: [-.62, .13, -.24] },
        { actor: extra('isoxys', .43, .60), spacing: [.1, -.30, -.68] },
        { actor: extra('isoxys', .37, .80), spacing: [-.27, .22, .67] }
      ].map(member => ({ ...member, alarm: 0 }));
      this.companion = new T.Vector3();
      this.escape = new T.Vector3();
      this.point = new T.Vector3();
      this.tangent = new T.Vector3();
      this.heading = new T.Vector3();
      const anchor = (actor, x, z, yaw) => {
        actor.object3D.position.set(x, cambrianBed(x,z)-.018, z);
        actor.firstElementChild.object3D.rotation.y = yaw;
        const shadow = actor.components['cronos-contact'];
        if (shadow) shadow.terrainGround = cambrianBed(x,z)+.007;
      };
      const sponge = primary('vauxia');
      const { x, z } = sponge.getAttribute('position');
      anchor(sponge, x, z, -.31);
      for (const [x,z,s,yaw] of [[-4.5,2.4,.56,1.8], [6.0,3.2,.57,2.9], [1.95,-6.55,.56,-1.4]]) {
        anchor(extra('vauxia',s,s), x,z,yaw);
      }
    },

    moveOnPath({ actor, path, ground, period, phase = 0 }, time) {
      const position = (time / period + phase) % 1;
      path.getPointAt(position, this.point);
      path.getTangentAt(position, this.tangent);
      const { x, z } = this.point;
      const floor = cambrianBed(x,z);
      const y = ground ? floor + .008 : this.point.y;
      actor.object3D.position.set(x, y, z);
      const shadow = actor.components['cronos-contact'];
      if (shadow) shadow.terrainGround = floor+.007;
      const model = actor.firstElementChild.object3D;
      model.rotation.y = Math.atan2(-this.tangent.z, this.tangent.x);
      if (ground) {
        const ahead = cambrianBed(x+this.tangent.x*.32,z+this.tangent.z*.32);
        model.rotation.z = Math.atan2(ahead-floor,.32);
      } else {
        path.getTangentAt((position+.027)%1,this.heading);
        const turn = this.tangent.x*this.heading.z-this.tangent.z*this.heading.x;
        model.rotation.x = T.MathUtils.clamp(turn*.7,-.25,.25);
        model.rotation.z = Math.asin(this.tangent.y)*.7;
      }
    },

    tick(time, delta) {
      this.start ??= time;
      const seconds = (time-this.start)/1000;
      const step = Math.min(delta/1000,.1);
      for (const route of this.routes) this.moveOnPath(route,seconds);
      const hunter = this.predator.object3D.position;
      const shoalPhase = seconds*.30;
      this.shoal.forEach((member, i) => {
        const { actor, spacing: [x, y, z] } = member;
        const swimmer = actor.object3D;
        const drift = shoalPhase*1.3 + i*.93;
        this.companion.set(
          -5.75 + .70*Math.sin(shoalPhase) + x + .19*Math.sin(drift),
          1.74 + .16*Math.sin(shoalPhase) + y + .10*Math.sin(drift*1.7),
          -1.5 + .92*Math.cos(shoalPhase) + z + .19*(Math.cos(drift)-1)
        );
        if (time === this.start) swimmer.position.copy(this.companion);
        this.escape.copy(swimmer.position).sub(hunter);
        const distance = Math.max(this.escape.length(),.1);
        const alarm = 1-T.MathUtils.smoothstep(distance,.85,2.45);
        member.alarm = T.MathUtils.damp(member.alarm,alarm,alarm>member.alarm ? 7 : 1.6,step);
        this.companion.addScaledVector(this.escape,member.alarm*1.33/distance);
        this.companion.y += member.alarm*(.26+(i%3)*.12);
        this.heading.copy(this.companion).sub(swimmer.position);
        const model = actor.firstElementChild;
        if (this.heading.lengthSq()>.001) {
          const yaw = Math.atan2(-this.heading.z,this.heading.x);
          const turn = Math.atan2(Math.sin(yaw-model.object3D.rotation.y),Math.cos(yaw-model.object3D.rotation.y));
          model.object3D.rotation.y += turn*Math.min(1,step*5);
          model.object3D.rotation.z = T.MathUtils.clamp(this.heading.y,-.24,.24);
        }
        swimmer.position.lerp(this.companion,1-Math.exp(-step*(1.6+member.alarm*4)));
        const clip = model.components['cronos-cambrian-model'];
        if (clip) clip.playbackRate = 1+member.alarm*1.2;
        const shadow = actor.components['cronos-contact'];
        if (shadow) shadow.terrainGround = cambrianBed(swimmer.position.x,swimmer.position.z)+.007;
      });
    }
  });
  const registerTerrainRoot = (name, period, offset) => AFRAME.registerComponent(name, {
    dependencies: ['cronos-contact'],
    init() {
      const position = this.el.object3D.position;
      const floor = terrainSurfaceHeight(position.x, position.z, period);
      position.y = floor + offset;
      this.el.components['cronos-contact'].terrainGround = floor + .006;
    }
  });
  registerTerrainRoot('cronos-carboniferous-root', 1, -.045);
  registerTerrainRoot('cronos-jurassic-root', 2, -.004);

  const registerTerrainRoute = (name, era) => AFRAME.registerComponent(name, {
    schema: {
      flying: { type: 'boolean' },
      width: { type: 'number' },
      depth: { type: 'number' },
      period: { type: 'number' },
      offset: { type: 'number' },
      halfLength: { type: 'number' }
    },
    init() {
      this.center = this.el.object3D.position.clone();
      this.model = this.el.firstElementChild.object3D;
    },
    tick(time) {
      this.started ??= time;
      const { flying, width, depth, period, offset, halfLength } = this.data;
      const angle = (time - this.started) / period * TAU + offset;
      const x = this.center.x + width * Math.sin(angle);
      const z = this.center.z + depth * Math.cos(angle);
      const dx = width * Math.cos(angle);
      const dz = -depth * Math.sin(angle);
      const heading = Math.atan2(-dz, dx);
      const floor = terrainSurfaceHeight(x, z, era);
      const contact = this.el.components['cronos-contact'];
      if (contact) {
        contact.terrainGround = floor + .006;
        contact.shadow.rotation.z = heading;
      }

      if (flying) {
        const altitude = this.center.y + .32 * Math.sin(2 * angle);
        this.el.object3D.position.set(x, altitude, z);
        this.model.rotation.set(.13, heading, .06 * Math.cos(2 * angle), 'YXZ');
      } else {
        const length = Math.hypot(dx, dz);
        const ux = dx / length, uz = dz / length;
        const ahead = terrainSurfaceHeight(x + ux * halfLength, z + uz * halfLength, era);
        const behind = terrainSurfaceHeight(x - ux * halfLength, z - uz * halfLength, era);
        this.el.object3D.position.set(x, Math.max(floor, (ahead + behind) / 2) + .009, z);
        this.model.rotation.set(0, heading, Math.atan2(ahead - behind, 2 * halfLength), 'YXZ');
      }
    }
  });

  registerTerrainRoute('cronos-carboniferous-route', 1);
  registerTerrainRoute('cronos-jurassic-route', 2);
  registerTerrainRoute('cronos-pleistocene-route', 3);

  AFRAME.registerComponent('cronos-scenery', {
    schema: { type: 'int', default: -1 },
    init() {
      this.stage = { group: new T.Group(), scene: this.el.sceneEl, ticks: [] };
      this.started = null;
      this.el.setObject3D('scenery', this.stage.group);
      if (this.data < 0) station(this.stage);
      else period(this.stage, this.data);
    },
    tick(time) {
      if (this.started === null) this.started = time;
      const localTime = (time - this.started) / 1000;
      this.stage.ticks.forEach(callback => callback(localTime));
    },
    remove() {
      this.stage.removed = true;
      this.el.removeObject3D('scenery');
      release(this.stage.group);
    }
  });
})();
