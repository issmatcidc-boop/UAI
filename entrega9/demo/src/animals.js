/* Modelos estilizados de CRONOS. Las articulaciones se animan dentro de cada malla. */
(() => {
  if (!window.AFRAME) return;
  const T = AFRAME.THREE;
  const TAU = Math.PI * 2;
  const vector = p => new T.Vector3(...p);
  const sphere = new T.SphereGeometry(1, 26, 18);

  function texture(pattern) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 96;
    const ctx = canvas.getContext('2d');
    const frame = ctx.createImageData(96, 96);
    let seed = 451;
    for (let y = 0; y < 96; y++) {
      for (let x = 0; x < 96; x++) {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        const scale = pattern === 'fur' ? Math.sin(x * 1.26 + y * .19) * 16 :
          Math.cos(y * .41 + Math.sin(x * .44) * 1.9) * 8;
        const shade = 203 + scale + (seed / 4294967296 - .5) * 36;
        const i = 4 * (y * 96 + x);
        frame.data[i] = frame.data[i + 1] = frame.data[i + 2] = shade;
        frame.data[i + 3] = 255;
      }
    }
    ctx.putImageData(frame, 0, 0);
    const map = new T.CanvasTexture(canvas);
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(pattern === 'fur' ? 3 : 2, 2);
    return map;
  }

  function sculptor() {
    const root = new T.Group();
    const motions = [];
    const materials = new Map();
    const textures = new Map();
    function material(color, pattern = 'smooth', roughness = .58) {
      const key = `${color}:${pattern}:${roughness}`;
      if (!materials.has(key)) {
        if (pattern !== 'smooth' && !textures.has(pattern)) textures.set(pattern, texture(pattern));
        const bumpMap = textures.get(pattern) || null;
        materials.set(key, new T.MeshStandardMaterial({
          color, roughness, bumpMap, bumpScale: pattern === 'fur' ? .082 : pattern === 'cuticle' ? .017 : .035
        }));
      }
      return materials.get(key);
    }
    function mesh(parent, geometry, material) {
      const object = new T.Mesh(geometry, material);
      parent.add(object);
      return object;
    }
    function volume(parent, center, radii, material) {
      const object = mesh(parent, sphere, material);
      object.position.set(...center);
      object.scale.set(...radii);
      return object;
    }
    function joint(parent, center) {
      const object = new T.Group();
      object.position.set(...center);
      parent.add(object);
      return object;
    }
    return { root, motions, material, mesh, volume, joint };
  }

  function curveMesh(model, parent, controls, radii, material, segments = 24, sides = 10) {
    const curve = new T.CatmullRomCurve3(controls.map(vector));
    const frames = curve.computeFrenetFrames(segments, false);
    const positions = [], uv = [], indices = [];
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const p = curve.getPointAt(t);
      const at = t * (radii.length - 1);
      const index = Math.min(radii.length - 2, Math.floor(at));
      const radius = T.MathUtils.lerp(radii[index], radii[index + 1], at - index);
      for (let j = 0; j <= sides; j++) {
        const angle = j * TAU / sides;
        const v = p.clone()
          .addScaledVector(frames.normals[i], radius * Math.cos(angle))
          .addScaledVector(frames.binormals[i], radius * Math.sin(angle));
        positions.push(v.x, v.y, v.z);
        uv.push(j / sides, t);
        if (!i || !j) continue;
        const a = i * (sides + 1) + j - 1, b = a - sides - 1;
        indices.push(b, b + 1, a, b + 1, a + 1, a);
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return model.mesh(parent, geometry, material);
  }

  function eye(m, parent, x, y, z, size, tint = '#191c18') {
    m.volume(parent, [x,y,z], [size,size*.95,size], m.material(tint, 'smooth', .26));
    m.volume(parent, [x + size*.26, y + size*.32, z + Math.sign(z)*size*.79],
      [size*.22,size*.19,size*.21], m.material('#cddad2', 'smooth', .33));
  }

  // A series of elliptical cross sections makes a single closed shell.
  function shell(m, parent, sections, material, skew = 0) {
    const positions = [], colors = [], uv = [], indices = [];
    const sides = 24;
    sections.forEach(([x, y, width, height], i) => {
      for (let j = 0; j <= sides; j++) {
        const angle = j * TAU / sides;
        const cross = Math.cos(angle);
        positions.push(x + skew * cross * cross, y + Math.sin(angle) * height, cross * width);
        const shade = .83 + .13 * Math.sin(angle) + .065 * Math.sin(j * 1.83 + i * 1.07);
        colors.push(shade, shade, shade);
        uv.push(i / (sections.length - 1), j / sides);
        if (!i || !j) continue;
        const a = i * (sides + 1) + j - 1, b = a - sides - 1;
        indices.push(b, a, b + 1, b + 1, a, a + 1);
      }
    });
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    return m.mesh(parent, geometry, material);
  }

  function cuticle(m, tint, roughness = .43) {
    const material = m.material(tint, 'cuticle', roughness);
    material.vertexColors = true;
    material.side = T.DoubleSide;
    return material;
  }

  function trilobite(m) {
    const { root, joint, material, motions } = m;
    const plate = cuticle(m, '#78503b');
    const axis = cuticle(m, '#90634a');
    const legs = material('#ac7959', 'shell', .58);
    shell(m, root, [[.25,.27,.04,.035],[.29,.31,.48,.12],[.46,.34,.57,.15],
      [.67,.34,.54,.155],[.87,.33,.39,.12],[1.04,.30,.19,.06],[1.08,.29,.003,.003]], plate, -.07);
    shell(m, root, [[.31,.44,.02,.02],[.48,.46,.22,.10],[.69,.46,.23,.10],
      [.88,.42,.16,.075],[.99,.37,.035,.018]], axis);
    shell(m, root, [[-.98,.19,.002,.002],[-.91,.23,.13,.045],[-.77,.25,.28,.075],
      [-.66,.27,.35,.09],[-.58,.26,.34,.08]], plate, -.06);
    for (let i = 0; i < 7; i++) {
      const x = .29 - i * .128, w = .52 - i * .026;
      shell(m, root, [[x-.103,.255,.68*w,.035],[x-.077,.292,w,.068],
        [x-.026,.306,.99*w,.081],[x+.039,.276,.88*w,.041]], plate, -.108);
      shell(m, root, [[x-.085,.337,.055,.023],[x-.049,.362,.182,.079],
        [x-.014,.374,.182,.081],[x+.038,.335,.093,.035]], axis);
      for (const side of [-1, 1]) {
        const leg = joint(root, [x,.213,side*w*.64]);
        curveMesh(m, leg, [[0,0,0],[-.025,-.05,side*.14],[.042,-.11,side*.205],
          [.128,-.224,side*.23]], [.028,.025,.016,.006], legs, 10, 6);
        motions.push(t => {
          leg.rotation.z = Math.sin(t*6.5-i*.73+side*1.15)*.33;
          leg.rotation.x = side*Math.max(0, Math.cos(t*6.5-i*.73+side*1.15))*.22;
        });
      }
    }
    for (const side of [-1, 1]) {
      const eye = m.volume(root, [.63,.427,side*.365], [.135,.075,.053], material('#241c19', 'shell', .29));
      eye.rotation.y = side * -.36;
      curveMesh(m, root, [[.45,.28,side*.44],[.25,.177,side*.55],
        [.14,.155,side*.59]], [.057,.043,.003], legs, 10, 8);
      const antenna = joint(root, [.93,.255,side*.125]);
      curveMesh(m, antenna, [[0,0,0],[.22,-.014,side*.059],[.50,.018,side*.18],
        [.65,.048,side*.29]], [.019,.015,.009,.002], legs, 18, 7);
      motions.push(t => { antenna.rotation.y = .16*Math.sin(t*2.3+side); });
    }
  }

  function anomalocaris(m) {
    const { root, material, joint, motions } = m;
    const body = cuticle(m, '#835149');
    const carapace = cuticle(m, '#ab6d53');
    const membrane = cuticle(m, '#b98165', .57);
    const edge = material('#744741', 'shell', .62);
    const eyeColor = material('#292124', 'shell', .33);
    shell(m, root, [[-1.67,.35,.003,.003],[-1.42,.38,.13,.07],[-1.12,.43,.24,.14],
      [-.74,.48,.32,.195],[-.25,.50,.39,.233],[.25,.51,.40,.244],[.65,.52,.39,.232],
      [.97,.52,.34,.20],[1.24,.48,.24,.122],[1.36,.445,.005,.005]], body);
    shell(m, root, [[.68,.55,.015,.01],[.82,.59,.35,.19],[1.01,.58,.36,.197],
      [1.235,.53,.26,.135],[1.34,.475,.01,.012]], carapace);
    for (let i = 0; i < 11; i++) {
      const x = .72 - i*.205, w = .40 - i*.023;
      for (const side of [-1, 1]) {
        const fin = joint(root, [x,.39,side*w*.77]);
        const span = .61 - i*.035;
        const flap = shell(m, fin, [[-.32,0,.006,.003],[-.25,0,span*.80,.027],
          [-.13,.018,span,.033],[.015,.037,span*.78,.028],[.126,.033,span*.39,.015],
          [.18,.02,.008,.003]], membrane, -.15);
        flap.position.z = side*span*.60;
        flap.rotation.y = side*.33;
        motions.push(t => { fin.rotation.x = side*(.11 + Math.sin(t*4.7-i*.68)*.42); });
        curveMesh(m, root, [[x-.09,.63-i*.016,side*w*.64],[x-.12,.58-i*.014,side*w*.91],
          [x-.135,.51-i*.012,side*w*.99]], [.016,.018,.009], edge, 7, 6);
      }
    }
    const tail = joint(root, [-1.44,.37,0]);
    for (const side of [-1, 0, 1]) {
      const fan = shell(m, tail, [[-.61,0,.004,.004],[-.49,.015,.106,.023],
        [-.29,.008,.14,.031],[0,0,.038,.022]], membrane);
      fan.rotation.y = side*.53;
      fan.position.z = side*.09;
    }
    motions.push(t => { tail.rotation.z = .16*Math.sin(t*4.7-7.1); });
    for (const side of [-1, 1]) {
      curveMesh(m, root, [[1.03,.61,side*.25],[1.08,.73,side*.44],[1.15,.78,side*.62]],
        [.076,.061,.052], edge, 12, 9);
      m.volume(root,[1.16,.785,side*.65],[.125,.103,.113],eyeColor);
      const arm = joint(root,[1.25,.394,side*.16]);
      const line = [[0,0,0],[.23,-.064,side*.06],[.43,-.20,side*.105],
        [.52,-.39,side*.09],[.43,-.56,side*.018],[.33,-.61,-side*.006]];
      const curve = new T.CatmullRomCurve3(line.map(vector));
      curveMesh(m,arm,line,[.106,.098,.083,.059,.035,.004],edge,24);
      for (let k=1; k<=9; k++) {
        const a = curve.getPointAt(k / 10);
        const radius = (.096 - k*.007) * (k % 2 ? 1 : .77);
        m.volume(arm, a.toArray(), [radius,.82*radius,radius], m.material('#ad7055', 'shell', .48));
        curveMesh(m,arm,[a.toArray(),[a.x-.044,a.y-.102,-side*.025+a.z],
          [a.x-.102,a.y-.144,-side*.08+a.z]], [.027,.014,.002], edge, 8, 6);
      }
      motions.push(t => {
        arm.rotation.y = side*(.05 + Math.sin(t*2.25)*.18);
        arm.rotation.z = Math.sin(t*2.25)*.12;
      });
    }
    motions.push(t => {
      root.rotation.z = .065*Math.sin(t*2.15);
      root.rotation.x = .085*Math.sin(t*1.18);
      root.position.y = .10*Math.sin(t*1.7);
    });
  }



  function arthropleura(m) {
    const { root, material, volume, joint, motions } = m;
    const shell = material('#634432','shell',.48);
    const crest = material('#a17442','shell',.54);
    const edge = material('#875339','shell',.49);
    const leg = material('#b2885c','shell');
    for (let i = 0; i < 14; i++) {
      const x = 1.17-i*.217;
      const width = .43 + Math.sin((i+.5)/14*Math.PI)*.17;
      const y = .42 + Math.sin(i*.35)*.035;
      const row = joint(root, [x,y,0]);
      volume(row,[0,0,0],[.155,.236,width],shell);
      volume(row,[.022,.093,0],[.142,.183,width*.85],crest);
      for (const side of [-1,1]) {
        volume(row,[-.035,-.025,side*width*.84],[.145,.122,.171],edge);
        const hinge = joint(row, [0,-.108,side*width*.8]);
        curveMesh(m,hinge,[[0,0,0],[.023,-.095,side*.11],[.122,-.24,side*.18]], [.061,.043,.014],leg,6,7);
        motions.push(t => { hinge.rotation.y = Math.sin(t*7.5-i*.58+side*.83)*.54; });
      }
      motions.push(t => { row.position.z = Math.sin(t*2.4-i*.49)*.083; });
    }
    volume(root,[1.38,.39,0],[.32,.214,.36],edge);
    for (const side of [-1,1]) {
      eye(m,root,1.47,.48,side*.249,.057);
      curveMesh(m,root,[[1.5,.43,side*.16],[1.76,.43,side*.26],[1.88,.50,side*.35]], [.036,.02,.004],leg,10,6);
    }
  }

  function meganeura(m) {
    const { root, material, volume, joint, motions, mesh } = m;
    const green = material('#506141','shell',.48);
    const bronze = material('#a9844c','shell',.46);
    const membrane = new T.MeshStandardMaterial({
      color: '#d6deb3', opacity: .53, transparent: true, side: T.DoubleSide, roughness: .41, depthWrite: false
    });
    const vein = material('#a7a585','smooth',.51);
    volume(root,[.34,.55,0],[.39,.24,.25],green);
    volume(root,[.68,.55,0],[.263,.22,.254],bronze);
    for (let i=0; i<11; i++) {
      const width = .135-i*.008;
      volume(root,[.18-i*.155,.51+Math.sin(i*.32)*.07,0],[.112,width,width], i%2 ? green : bronze);
    }
    for (const side of [-1,1]) {
      eye(m,root,.77,.623,side*.189,.17,'#505e36');
      for (let i=0; i<2; i++) {
        const wing = joint(root,[.37-i*.29,.672,side*.132]);
        const outline = new T.Shape();
        outline.moveTo(0,0);
        outline.bezierCurveTo(.31,.36,.25,1.53,.006,1.68);
        outline.bezierCurveTo(-.24,1.60,-.27,.65,0,0);
        const blade = mesh(wing,new T.ShapeGeometry(outline,19),membrane);
        blade.rotation.x = side * Math.PI/2;
        blade.scale.y = i ? 1.04 : 1.19;
        curveMesh(m,wing,[[0,.003,0],[.068,.012,side*.76],[.014,.012,side*1.65]],
          [.021,.012,.003],vein,14,6);
        for (let j=1; j<7; j++) {
          const z=j*.22;
          for (const edge of [-1,1]) curveMesh(m,wing,[[.025,.009,side*z],[edge*.09,.013,side*(z+.10)],
            [edge*.144,.008,side*(z+.18)]],[.007,.006,.003],vein,5,5);
        }
        motions.push(t => { wing.rotation.x = side*(.22+Math.sin(t*26-i*.65)*.57); });
      }
      for (let i=0;i<3;i++) curveMesh(m,root,[[.21+i*.158,.47,side*.124],[.13+i*.143,.29,side*.27],
        [.23+i*.146,.23,side*.32]],[.041,.025,.008],green,8,7);
    }
    motions.push(t => { root.rotation.z = Math.sin(t*2.5)*.12; root.rotation.x = Math.sin(t*2.8)*.15; });
  }

  const quadrupeds = {
    brachiosaurus: { body: '#646d43', top: '#788953', bottom: '#b1a471', limb: '#596b47', bodySize: [1.36,.76,.66], back: 1.02, front: 1.35, pattern: 'skin' },
    stegosaurus: { body: '#626f49', top: '#788358', bottom: '#a19460', limb: '#596446', bodySize: [1.37,.75,.64], back: 1.08, front: .86, pattern: 'skin' },
    mammoth: { body: '#704832', top: '#956447', bottom: '#946b4e', limb: '#694938', bodySize: [1.36,.92,.75], back: 1.01, front: 1.16, pattern: 'fur' },
    rhino: { body: '#666258', top: '#80796c', bottom: '#968a76', limb: '#5c5950', bodySize: [1.42,.73,.69], back: .89, front: .94, pattern: 'fur' }
  };

  function quadruped(m, kind) {
    const { root, material, volume, joint, motions, mesh } = m;
    const settings = quadrupeds[kind];
    const { pattern, front, back, bodySize } = settings;
    const coat = material(settings.body, pattern, .79);
    const top = material(settings.top, pattern, .76);
    const belly = material(settings.bottom, pattern, .77);
    const legs = material(settings.limb, pattern, .81);
    const hoof = material('#39372c','skin',.77);
    const ivory = material(kind === 'rhino' ? '#b8a78b' : '#efe0b1','skin',.54);
    const centerY = (front+back)*.5 + .19;
    volume(root,[0,centerY,0],bodySize,coat);
    volume(root,[-.18,centerY+.255,0],[1.06,bodySize[1]*.66,bodySize[2]*.91],top);
    volume(root,[.22,centerY-.248,0],[1.02,bodySize[1]*.61,bodySize[2]*.83],belly);
    for (const [x,height] of [[-.81,back],[.82,front]]) {
      for (const side of [-1,1]) {
        const z=side*bodySize[2]*.69;
        const leg = joint(root,[x,height,z]);
        const strong = kind === 'mammoth' || kind === 'rhino';
        volume(leg,[0,-.18,0],[strong ? .29 : .245,height*.43,.216],coat);
        curveMesh(m,leg,[[0,-.17,0],[x<0 ? -.13 : .06,-height*.57,0],[.06,-height*.997,0]],
          strong ? [.209,.143,.153] : [.178,.116,.114],legs,16,11);
        volume(leg,[.086,-height+.071,0],strong ? [.221,.113,.168] : [.166,.093,.135],hoof);
        const phase = x*2+side*1.59;
        motions.push(t => { leg.rotation.z = Math.sin(t*3.2+phase)*.24; });
      }
    }
    const tail = joint(root,[-1.09,centerY+.13,0]);
    const long = kind === 'stegosaurus' || kind === 'brachiosaurus';
    const end = long ? -2.21 : -.66;
    curveMesh(m,tail,[[0,0,0],[-.61,-.065,0],[end*.76,-.21,.08],[end,-.21,0]],
      [long ? .35 : .132,.18,.086,.012],coat,27,12);
    motions.push(t=> { tail.rotation.y=Math.sin(t*2.3)*.22; tail.rotation.z=.05*Math.cos(t*1.64); });

    if (kind === 'brachiosaurus') {
      const neck = joint(root,[.86,1.57,0]);
      curveMesh(m,neck,[[0,0,0],[.20,.65,0],[.49,1.50,.018],[.73,2.15,0]],
        [.48,.33,.231,.19],coat,27,14);
      volume(neck,[.87,2.14,0],[.405,.249,.279],top);
      volume(neck,[1.09,2.013,0],[.29,.122,.217],belly);
      for (const side of [-1,1]) eye(m,neck,.91,2.22,side*.249,.067);
      motions.push(t => { neck.rotation.z = Math.sin(t*1.73)*.138; neck.rotation.y = Math.sin(t*1.23)*.16; });
    } else if (kind === 'stegosaurus') {
      curveMesh(m,root,[[.77,1.19,0],[1.38,.86,0],[1.79,.73,0]],[.464,.285,.203],coat,20,13);
      volume(root,[1.78,.73,0],[.34,.229,.24],top);
      volume(root,[1.98,.67,0],[.218,.109,.167],belly);
      for (const side of [-1,1]) eye(m,root,1.83,.802,side*.218,.068);
      const plate = new T.Shape();
      plate.moveTo(-.37,0);
      plate.quadraticCurveTo(-.31,.61,0,.93);
      plate.quadraticCurveTo(.29,.76,.364,.14);
      plate.quadraticCurveTo(.05,-.12,-.37,0);
      const geometry = new T.ExtrudeGeometry(plate,{ depth:.045,curveSegments:9,bevelEnabled:true,bevelThickness:.033,bevelSize:.054,bevelSegments:2 });
      for (let i=0;i<11;i++) {
        const x = -1.73+i*.275;
        const scale = .42+.53*Math.sin((i+.3)/11*Math.PI);
        const plateMesh = mesh(root,geometry,material(i%2 ? '#bb7448' : '#d49b55','skin',.69));
        plateMesh.position.set(x,centerY+.7-.35*Math.abs(x),i%2 ? .13 : -.13);
        plateMesh.scale.setScalar(scale);
        plateMesh.rotation.z = -.22+i*.024;
      }
      for (const side of [-1,1]) {
        for (let i=0;i<2;i++) curveMesh(m,tail,[[-1.56-i*.3,-.2,side*.015],[-1.61-i*.3,-.07,side*.25],
          [-1.71-i*.3,.17,side*.44]],[.09,.053,.004],ivory,13,9);
      }
    } else if (kind === 'mammoth') {
      volume(root,[.59,1.84,0],[.79,.73,.69],coat);
      volume(root,[1.12,1.61,0],[.62,.907,.60],coat);
      volume(root,[1.2,2.085,0],[.466,.48,.49],top);
      for (const side of [-1,1]) {
        volume(root,[.94,1.63,side*.539],[.373,.39,.126],belly).rotation.x=side*.23;
        eye(m,root,1.39,1.71,side*.502,.091);
        curveMesh(m,root,[[1.27,1.13,side*.33],[1.72,.86,side*.497],[2.17,.84,side*.50],
          [2.52,1.10,side*.48],[2.57,1.36,side*.46]],[.129,.114,.081,.044,.005],ivory,31,12);
      }
      const trunk = joint(root,[1.52,1.39,0]);
      curveMesh(m,trunk,[[0,0,0],[.26,-.41,.033],[.30,-.86,.064],[.35,-1.13,.11],[.54,-1.10,.13]],
        [.263,.184,.129,.093,.081],coat,30,14);
      volume(trunk,[.533,-1.107,.128],[.096,.088,.08],belly);
      motions.push(t => { trunk.rotation.y = .25*Math.sin(t*2.11); trunk.rotation.z = .23*Math.sin(t*1.85); });
    } else {
      volume(root,[.71,1.51,0],[.74,.69,.68],coat);
      const head = joint(root,[1.03,1.19,0]);
      volume(head,[.47,-.018,0],[.68,.424,.437],coat);
      volume(head,[.83,-.135,0],[.382,.248,.298],belly);
      curveMesh(m,head,[[.94,.16,0],[1.039,.43,0],[1.008,.67,0],[.873,.85,0]],[.201,.154,.084,.004],ivory,23,12);
      curveMesh(m,head,[[.355,.284,0],[.41,.54,0],[.36,.69,0]],[.143,.081,.005],ivory,17,10);
      for (const side of [-1,1]) {
        volume(head,[.127,.43,side*.33],[.112,.232,.10],top).rotation.x = side*.49;
        eye(m,head,.5,.121,side*.388,.074);
      }
      motions.push(t => { head.rotation.z = Math.sin(t*1.5)*.076; });
    }
  }

  const builders = { trilobite, anomalocaris, arthropleura, meganeura };
  const shadowMap = (() => {
    let map;
    return () => {
      if (map) return map;
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 128;
      const ctx = canvas.getContext('2d');
      const gradient = ctx.createRadialGradient(64,64,2,64,64,63);
      gradient.addColorStop(0,'rgba(0,0,0,.78)');
      gradient.addColorStop(.45,'rgba(0,0,0,.34)');
      gradient.addColorStop(1,'rgba(0,0,0,0)');
      ctx.fillStyle = gradient;
      ctx.fillRect(0,0,128,128);
      map = new T.CanvasTexture(canvas);
      return map;
    };
  })();

  AFRAME.registerComponent('cronos-animal', {
    schema: { type: 'string' },
    init() {
      this.sculpt = sculptor();
      if (builders[this.data]) builders[this.data](this.sculpt);
      else quadruped(this.sculpt, this.data);
      this.el.setObject3D('organism',this.sculpt.root);
    },
    tick(time) {
      const seconds = time/1000;
      this.sculpt.motions.forEach(update => update(seconds));
    },
    remove() {
      this.el.removeObject3D('organism');
      const geometries = new Set(), materials = new Set(), textures = new Set();
      this.sculpt.root.traverse(object => {
        if (object.geometry && object.geometry !== sphere) geometries.add(object.geometry);
        if (object.material) materials.add(object.material);
      });
      for (const geometry of geometries) geometry.dispose();
      for (const material of materials) {
        if (material.bumpMap) textures.add(material.bumpMap);
        material.dispose();
      }
      for (const texture of textures) texture.dispose();
    }
  });

  AFRAME.registerComponent('cronos-contact', {
    schema: { ground: { type: 'number', default: -.014 }, size: { type: 'number', default: 1 } },
    init() {
      this.shadow = new T.Mesh(new T.PlaneGeometry(4,2.4), new T.MeshBasicMaterial({
        map: shadowMap(), opacity:.48, transparent:true, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1
      }));
      this.shadow.rotation.x = -Math.PI/2;
      this.shadow.scale.setScalar(this.data.size);
      this.el.setObject3D('contact', this.shadow);
    },
    tick() {
      const height = this.el.object3D.position.y;
      this.shadow.position.y = (this.terrainGround ?? this.data.ground) - height;
      this.shadow.material.opacity = .48 / (1 + height * .62);
    },
    remove() {
      this.el.removeObject3D('contact');
      this.shadow.geometry.dispose();
      this.shadow.material.dispose();
    }
  });

  AFRAME.registerComponent('cronos-billboard', {
    init() { this.center = new T.Vector3(); },
    tick() {
      const camera = this.el.sceneEl.camera;
      if (!camera) return;
      camera.getWorldPosition(this.center);
      this.el.object3D.lookAt(this.center);
    }
  });
})();
