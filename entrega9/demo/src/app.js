/* CRONOS: navegación, puntos interactivos y controles. */
const scene = document.querySelector('#scene');
const world = document.querySelector('#world');
const camera = document.querySelector('#camera');
const rig = document.querySelector('#rig');
const lepidodendron = {
  kind: 'lepidodendron', name: 'Lepidodendron',
  desc: 'Licopodio arborescente de los pantanos del Carbonífero. Las hojas dejaban cicatrices romboidales en el tronco y la copa se dividía en ramas bifurcadas.'
};
const eras = [
  {
    id: 'cambrian', name: 'CÁMBRICO', title: 'Un océano en transformación',
    age: 'Hace 508 millones de años', period: 'CÁMBRICO · OCÉANO PRIMITIVO', date: '≈ 508 Ma',
    summary: 'Recorre un fondo marino inspirado en el esquisto de Burgess. Sobre el sedimento se cruzan nadadores, animales que reptan y esponjas fijas al fondo.',
    fact: 'Los fósiles del esquisto de Burgess conservan partes blandas como patas, antenas y apéndices natatorios. La escena amplía los animales pequeños para que puedas observarlos.',
    colors: { sky: '#164b58', horizon: '#79b3a1', ground: '#685d49', accent: '#65e5d2', leaf: '#78ba9d' },
    animals: [
      { kind: 'trilobite', name: 'Olenoides serratus', desc: 'Este trilobite recorría el fondo marino. Sus fósiles conservan el caparazón segmentado, las antenas y las patas articuladas.' },
      { kind: 'anomalocaris', name: 'Anomalocaris canadensis', desc: 'Nadaba ondulando las aletas laterales. Sus grandes ojos y apéndices frontales lo ayudaban a localizar y capturar presas blandas.' },
      { kind: 'isoxys', name: 'Isoxys acutangulus', desc: 'Artrópodo nadador con un caparazón de dos valvas, espinas en los extremos y grandes ojos. Sus apéndices ventrales lo impulsaban en el agua.' },
      { kind: 'hallucigenia', name: 'Hallucigenia sparsa', desc: 'Caminaba sobre patas blandas y delgadas llamadas lobópodos. Dos hileras de espinas rígidas sobresalían del dorso.' },
      { kind: 'wiwaxia', name: 'Wiwaxia corrugata', desc: 'Se desplazaba lentamente sobre el fondo con una cara ventral blanda. Llevaba pequeñas escamas superpuestas y largas espinas en el dorso.' },
      { kind: 'marrella', name: 'Marrella splendens', desc: 'Dos pares de espinas largas nacían de su cabeza. Bajo el tronco tenía una serie de apéndices, algunos con ramas plumosas.' },
      { kind: 'vauxia', name: 'Vauxia gracilenta', desc: 'Esponja fijada al sustrato. Filtraba partículas del agua a través de sus paredes porosas. Cada rama desembocaba en una abertura en la punta.' }
    ],
    caption: 'MARES CÁMBRICOS · PLATAFORMA CONTINENTAL'
  },
  {
    id: 'carboniferous', name: 'CARBONÍFERO', title: 'El bosque de los gigantes',
    age: 'Hace 310 millones de años', period: 'CARBONÍFERO · BOSQUE PANTANOSO', date: '≈ 310 Ma',
    summary: 'Un bosque cálido y húmedo se extiende sobre tierras bajas anegadas. Helechos arborescentes y licopodios dominan el paisaje.',
    fact: 'Artrópodos como Arthropleura y grandes insectos alados vivieron en ecosistemas carboníferos; su tamaño dependía de varios factores, no solo del oxígeno.',
    colors: { sky: '#304842', horizon: '#a5a275', ground: '#263b32', accent: '#d2c978', leaf: '#77a474' },
    animals: [
      { kind: 'arthropleura', name: 'Arthropleura', desc: 'Miriápodo gigante conocido por fósiles del Carbonífero y Pérmico temprano. Las huellas fósiles ayudan a reconstruir su tamaño.' },
      { kind: 'meganeura', name: 'Meganeura monyi', desc: 'Insecto volador del Carbonífero tardío, parecido a una libélula y con una gran envergadura alar.' },
      { kind: 'amphibamus', name: 'Amphibamus grandiceps', desc: 'Pequeño anfibio del Carbonífero tardío con cuatro dedos delanteros y cinco traseros. Sus fósiles se han encontrado en Mazon Creek, Illinois.' },
      { kind: 'euproops', name: 'Euproops danae', desc: 'Pariente fósil de los cangrejos herradura actuales. Tenía un caparazón espinoso y una prolongación posterior fina llamada telson. Se han encontrado ejemplares en Mazon Creek, Illinois.' },
      { kind: 'douglassarachne', name: 'Douglassarachne acanthopoda', desc: 'Arácnido del Carbonífero tardío con abdomen segmentado y patas robustas cubiertas de espinas curvas. Su fósil proviene de Mazon Creek, Illinois.' },
      lepidodendron
    ],
    caption: 'BOSQUE HÚMEDO · 310 MILLONES DE AÑOS'
  },
  {
    id: 'jurassic', name: 'JURÁSICO', title: 'Gigantes entre coníferas',
    age: 'Hace 150 millones de años', period: 'JURÁSICO TARDÍO · VALLE BOSCOSO', date: '≈ 150 Ma',
    summary: 'Coníferas, cicadales y helechos enmarcan un valle recorrido por dinosaurios. La escena evoca ecosistemas del Jurásico tardío.',
    fact: 'Braquiosaurios y estegosaurios coexistieron en Norteamérica durante el Jurásico tardío, hace alrededor de 150 millones de años.',
    colors: { sky: '#7898a0', horizon: '#d4c39b', ground: '#4c6940', accent: '#d6bf73', leaf: '#75a66e' },
    animals: [
      { kind: 'brachiosaurus', name: 'Brachiosaurus altithorax', desc: 'Saurópodo de gran tamaño, con patas delanteras más largas que las traseras y un cuello elevado.' },
      { kind: 'stegosaurus', name: 'Stegosaurus stenops', desc: 'Dinosaurio herbívoro reconocible por sus placas óseas dorsales y las púas de la cola.' },
      { kind: 'allosaurus', name: 'Allosaurus fragilis', desc: 'Dinosaurio carnívoro bípedo de la formación Morrison. Tenía una cresta sobre cada ojo, brazos con tres dedos y una cola larga que equilibraba el cuerpo.' },
      { kind: 'dryosaurus', name: 'Dryosaurus elderae', desc: 'Herbívoro bípedo de la formación Morrison. Tenía patas traseras largas y una cola delgada que ayudaba a equilibrar el cuerpo.' },
      { kind: 'fruitafossor', name: 'Fruitafossor windscheffeli', desc: 'Pequeño mamífero del Jurásico tardío. Sus patas delanteras y sus garras robustas estaban adaptadas para excavar. Aquí aparece ampliado para que puedas observarlo mejor.' }
    ],
    caption: 'JURÁSICO TARDÍO · LLANURAS DE MORRISON'
  },
  {
    id: 'pleistocene', name: 'PLEISTOCENO', title: 'La estepa de hielo',
    age: 'Hace 30.000 años', period: 'PLEISTOCENO TARDÍO · ESTEPA FRÍA', date: '≈ 30.000 años',
    summary: 'El viento barre la nieve y deja al descubierto parches de estepa. Recorre la llanura y sus laderas para encontrar a sus habitantes.',
    fact: 'En las estepas frías del Pleistoceno crecían gramíneas y otras hierbas bajas que alimentaban a grandes herbívoros como el mamut y el bisonte.',
    colors: { sky: '#91a8b1', horizon: '#e4e1d3', ground: '#abb9b5', accent: '#e7f5ee', leaf: '#d7e5df' },
    animals: [
      { kind: 'mammoth', name: 'Mamut lanudo', desc: 'Elefántido adaptado al frío, con pelaje denso, orejas pequeñas y colmillos curvos.' },
      { kind: 'rhino', name: 'Rinoceronte lanudo', desc: 'Rinoceronte pleistocénico cubierto de pelo espeso y provisto de dos cuernos.' },
      { kind: 'reindeer', name: 'Reno', desc: 'Rangifer tarandus. Sus pezuñas anchas le ayudan a desplazarse sobre suelos blandos y nevados. Sus astas se renuevan cada año.' },
      { kind: 'bison', name: 'Bisonte de estepa', desc: 'Bison priscus. Este herbívoro tenía hombros robustos y cuernos anchos y curvados. Recorría paisajes abiertos en busca de alimento.' },
      { kind: 'homotherium', name: 'Dientes de sable', desc: 'Homotherium latidens. Felino de patas delanteras largas y colmillos superiores aplanados. Se han encontrado restos de esta especie en Siberia.' },
      { kind: 'arctic-fox', name: 'Zorro ártico', desc: 'Vulpes lagopus. En invierno su pelaje espeso conserva el calor. Su cola tupida puede cubrirle el hocico cuando se acurruca.' }
    ],
    caption: 'ESTEPA DEL PLEISTOCENO · 30.000 AÑOS ANTES DEL PRESENTE'
  }
];
let current = null;
let transitioning = false;
let audio = null;
let audioOn = false;
let toastTimer = 0;
let pointerStart = null;
let dragged = false;
let fieldPanel = null;
let vrNavigation = null;
const $=s=>document.querySelector(s);
const make=(tag,attrs={},parent=world)=>{const e=document.createElement(`a-${tag}`);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,v);parent.appendChild(e);return e;};
const anim = (entity, property, to, duration) => {
  entity.setAttribute(`animation__${property}`, {
    property, to, dur: duration, dir: 'alternate', loop: true, easing: 'easeInOutSine'
  });
};
function bindWorldClick(entity, callback) {
  entity.addEventListener('click', event => {
    if (event.detail?.cursorEl === $('#mouse-cursor') && dragged) return;
    return callback();
  });
}

function makeButton(text, position, callback, accent, parent) {
  const group = make('entity', { position }, parent);
  const button = make('plane', {
    width: 2.25, height: .46, class: 'portal-button',
    material: 'shader: flat; color: #102c2b; transparent: true; opacity: .9; side: double'
  }, group);
  const edge = make('plane', {
    width: 2.31, height: .52, position: '0 0 -.01',
    material: `shader: flat; color: ${accent}; transparent: true; opacity: .58`
  }, group);
  make('text', {
    value: text, align: 'center', anchor: 'center', width: 3.8,
    color: '#edf9f2', position: '0 0 .02'
  }, group);
  bindWorldClick(button, callback);
  button.addEventListener('mouseenter', () => edge.setAttribute('material', 'opacity', 1));
  button.addEventListener('mouseleave', () => edge.setAttribute('material', 'opacity', .58));
  return group;
}
function destinationButtons() {
  const list = $('#destination-list');
  list.replaceChildren();
  eras.forEach((era, index) => {
    const button = document.createElement('button');
    button.className = 'destination-row';
    button.type = 'button';
    button.style.setProperty('--destination-accent', era.colors.accent);
    button.innerHTML = `<span class="destination-beacon" aria-hidden="true"></span><span class="destination-name">${era.name}<small>${era.date}</small></span><span class="destination-mark" aria-hidden="true">↗</span>`;
    button.addEventListener('click', () => travel(index));
    list.append(button);
  });
}

function resetWorld() {
  world.replaceChildren();
  vrNavigation = null;
  rig.setAttribute('position', '0 0 0');
  if (scene.is('vr-mode')) return;

  camera.setAttribute('position', '0 1.65 0');
  camera.setAttribute('rotation', '0 0 0');
  const look = camera.components['look-controls'];
  look?.yawObject?.rotation.set(0, 0, 0);
  look?.pitchObject?.rotation.set(0, 0, 0);
  camera.components['wasd-controls']?.velocity?.set(0, 0, 0);
}
function refreshVRNavigation() {
  vrNavigation?.remove();
  vrNavigation = null;
  if (!scene.is('vr-mode')) return;

  vrNavigation = make('entity');
  if (current) {
    makeButton('VOLVER A LA ESTACION', '0 3.6 -6.8', () => travel(-1), current.colors.accent, vrNavigation);
    return;
  }
  eras.forEach((era, index) => {
    const name = era.name.normalize('NFD').replace(/\p{Diacritic}/gu, '');
    const x = index % 2 === 0 ? -1.27 : 1.27;
    const y = index < 2 ? 2.3 : 1.72;
    makeButton(name, `${x} ${y} -7.6`, () => travel(index), era.colors.accent, vrNavigation);
  });
}

function station() {
  current = null;
  resetWorld();
  make('entity', { 'cronos-scenery': -1 });
  $('#app').dataset.view = 'station';
  refreshVRNavigation();
}

const animalPlacements = [
  [
    { x: -.22, y: -.035, z: -4.87, scale: 1.72, angle: -25, marker: .44 },
    { x: 3.2, y: 2.35, z: -6.4, scale: 3.17, angle: 164, marker: .32 },
    { x: -5.75, y: 1.74, z: -.58, scale: .69, angle: 28, marker: .78 },
    { x: -.4, y: -.035, z: 4.15, scale: .71, angle: -35, marker: .70 },
    { x: 4.62, y: -.035, z: 2.25, scale: .79, angle: 162, marker: .70 },
    { x: 5.35, y: 1.15, z: .9, scale: .87, angle: 21, marker: .73 },
    { x: -2.45, y: -.035, z: 5.8, scale: .76, angle: -18, marker: 1.18 }
  ],
  [
    { x: -.2, y: 0, z: -3.8, scale: 1.03, angle: 0, marker: .56, shadow: .66,
      route: { width: 1.28, depth: 1.38, period: 27000, offset: 2.5, halfLength: 1.04 } },
    { x: 0, y: 3.45, z: -.55, scale: 1.39, angle: 0, marker: .53, shadow: .72,
      route: { flying: true, width: 7.65, depth: 7.45, period: 53000, offset: 2.5 } },
    { x: -2, y: 0, z: 8, scale: .98, angle: 0, marker: .52, shadow: .28,
      route: { width: .67, depth: .45, period: 18000, offset: -.82, halfLength: .37 } },
    { x: -5, y: 0, z: -4.55, scale: 1, angle: 0, marker: .42, shadow: .23,
      route: { width: .75, depth: .34, period: 30000, offset: 1.05, halfLength: .24 } },
    { x: 6.75, y: 0, z: 4.65, scale: 1, angle: 0, marker: .58, shadow: .33,
      route: { width: .74, depth: .51, period: 20000, offset: 2.65, halfLength: .42 } },
    { x: 2.1, y: 0, z: -16.8, scale: 13.1, angle: -13, marker: .17, markerOffset: 1.06, shadow: .064 }
  ],
  [
    { x: 1.25, y: 0, z: -17.6, scale: 1.36, angle: -3, marker: 3.04, markerOffset: .7 },
    { x: -1.1, y: 0, z: -10, scale: 1, angle: 0, marker: 2.63, shadow: .9,
      route: { width: 2.6, depth: 2.3, period: 33000, offset: -.30, halfLength: .96 } },
    { x: -15.125, y: 0, z: -8.75, scale: 1, angle: 0, marker: 2.86, shadow: .82,
      route: { width: 1.25, depth: 1.9, period: 22500, offset: 1.05, halfLength: .52 } },
    { x: 5.6, y: 0, z: 11.75, scale: 1, angle: 0, marker: 1.76, shadow: .44,
      route: { width: 1.28, depth: 1.13, period: 15000, offset: .4, halfLength: .48 } },
    { x: 1.38, y: 0, z: -3.3, scale: 1, angle: 0, marker: .41, shadow: .23,
      route: { width: .55, depth: .43, period: 18000, offset: .44, halfLength: .24 } }
  ],
  [
    { x: -1.8, y: 0, z: -8.6, scale: 1, angle: 0, marker: 3.53, shadow: 1.22,
      route: { width: 1.55, depth: 1.24, period: 22500, offset: -.43, halfLength: .82 } },
    { x: 5.85, y: 0, z: -11.2, scale: 1, angle: 0, marker: 2.26, shadow: .95,
      route: { width: 1.23, depth: 1.03, period: 19200, offset: -.52, halfLength: .71 } },
    { x: 3.5, y: 0, z: 6, scale: 1, angle: 0, marker: 2.25, shadow: .52,
      route: { width: 1.65, depth: 1.12, period: 20500, offset: -.53, halfLength: .49 } },
    { x: -8.25, y: 0, z: 12.85, scale: 1, angle: 0, marker: 2.63, shadow: .88,
      route: { width: 1.28, depth: .9, period: 21700, offset: -.43, halfLength: .73 } },
    { x: -10.75, y: 0, z: -6, scale: 1, angle: 0, marker: 1.77, shadow: .52,
      route: { width: 1.43, depth: 1.08, period: 19800, offset: 1.1, halfLength: .51 } },
    { x: 6, y: 0, z: 1.75, scale: 1, angle: 0, marker: .88, shadow: .27, phase: .19,
      route: { width: .76, depth: .59, period: 12300, offset: 1.3, halfLength: .25 } }
  ]
];

function makeOrganism(organism, placement) {
  const { x, y, z, scale, angle, dx, rise, time, marker, markerOffset = 0, shadow, route, phase = 0 } = placement;
  const accent = current.colors.accent;
  const cambrian = current.id === 'cambrian';
  const carboniferous = current.id === 'carboniferous';
  const jurassic = current.id === 'jurassic';
  const path = make('entity', {
    position: [x, y, z].join(' '),
    ...(marker !== undefined && { 'data-organism': organism.kind }),
    'cronos-contact': { size: scale * (shadow ?? (cambrian ? .29 : 1.19)) }
  });
  const model = make('entity', {
    scale: [scale, scale, scale].join(' '), rotation: [0, angle, 0].join(' ')
  }, path);
  const procedural = ['trilobite', 'anomalocaris', 'arthropleura', 'meganeura', 'brachiosaurus', 'stegosaurus', 'mammoth', 'rhino'];
  if (procedural.includes(organism.kind)) {
    model.setAttribute('cronos-animal', organism.kind);
  }
  if (cambrian) {
    model.setAttribute('cronos-cambrian-model', { kind: organism.kind });
  } else if (carboniferous) {
    model.setAttribute('cronos-carboniferous-model', { kind: organism.kind, phase });
    if (route) path.setAttribute('cronos-carboniferous-route', route);
    else path.setAttribute('cronos-carboniferous-root', '');
  } else if (jurassic) {
    model.setAttribute('cronos-jurassic-model', { kind: organism.kind });
    if (route) path.setAttribute('cronos-jurassic-route', route);
    else path.setAttribute('cronos-jurassic-root', '');
  } else if (route) {
    model.setAttribute('cronos-pleistocene-model', { kind: organism.kind, phase });
    path.setAttribute('cronos-pleistocene-route', route);
  } else {
    anim(path, 'position', `${x + dx} ${y + rise} ${z - .44}`, time);
    anim(model, 'rotation', `0 ${angle + Math.sign(dx) * 12} 0`, time);
  }

  if (marker === undefined) return;
  const brand = make('entity', { position: `0 ${marker * scale} ${markerOffset}`, 'cronos-billboard': '' }, path);
  if (cambrian) brand.setAttribute('scale', '0.86 0.86 0.86');
  const hit = make('circle', { class: 'hotspot', radius: cambrian ? .285 : .4, position: '0 0 .01',
    material: 'shader: flat; transparent: true; opacity: 0; depthWrite: false; side: double' }, brand);
  const ring = make('ring', { 'radius-inner': .108, 'radius-outer': .133, 'segments-theta': 28,
    material: `shader: flat; color: ${accent}; fog: false; side: double` }, brand);
  const echo = make('ring', { 'radius-inner': .164, 'radius-outer': .178, 'segments-theta': 28,
    material: `shader: flat; color: ${accent}; opacity: .47; transparent: true; depthWrite: false; fog: false` }, brand);
  make('circle', { position: '0 0 .004', radius: .041, material: 'shader: flat; color: #fff6d8; fog: false' }, brand);
  anim(echo, 'scale', '1.26 1.26 1.26', 1050);
  hit.addEventListener('mouseenter', () => ring.setAttribute('material', 'color', '#ffffff'));
  hit.addEventListener('mouseleave', () => ring.setAttribute('material', 'color', accent));
  bindWorldClick(hit, () => showOrganism(organism));
}

function buildEra(era, index) {
  current = era;
  resetWorld();
  make('entity', { 'cronos-scenery': index });
  era.animals.forEach((organism, i) => makeOrganism(organism, animalPlacements[index][i]));
  if (era.id === 'cambrian') make('entity', { 'cronos-cambrian-life': '' });
  if (era.id === 'carboniferous') {
    makeOrganism(lepidodendron, { x: -9.6, y: 0, z: 8.8, scale: 10.8, angle: 48, shadow: .066, phase: .32 });
    makeOrganism(lepidodendron, { x: 12, y: 0, z: 8.1, scale: 11.9, angle: 116, shadow: .065, phase: .69 });
  }
  $('#app').dataset.view = era.id;
  refreshVRNavigation();
}
function showFieldPanel(organism) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 320;
  const context = canvas.getContext('2d');
  context.fillStyle = '#0a2026';
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.strokeStyle = '#a2f2d7';
  context.lineWidth = 3;
  context.strokeRect(7, 7, 754, 306);
  context.fillStyle = '#a2f2d7';
  context.font = '20px system-ui';
  context.fillText('FICHA DE CAMPO', 38, 53);
  context.fillStyle = '#edf7f3';
  context.font = 'bold 38px system-ui';
  context.fillText(organism.name, 38, 110);
  context.font = '28px system-ui';
  let line = '';
  let y = 165;
  for (const word of organism.desc.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (context.measureText(next).width <= 692) {
      line = next;
      continue;
    }
    context.fillText(line, 38, y);
    y += 40;
    line = word;
  }
  context.fillText(line, 38, y);

  const { CanvasTexture, Mesh, MeshBasicMaterial, PlaneGeometry, SRGBColorSpace } = AFRAME.THREE;
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  fieldPanel = new Mesh(new PlaneGeometry(1.65, .688), new MeshBasicMaterial({ map: texture, fog: false }));
  fieldPanel.position.set(0, -.57, -2.1);
  camera.object3D.add(fieldPanel);
}

function showOrganism(organism) {
  hideOrganism();
  if (scene.is('vr-mode')) {
    showFieldPanel(organism);
    return;
  }
  $('#organism-name').textContent = organism.name;
  $('#organism-description').textContent = organism.desc;
  $('#organism-card').hidden = false;
}

function hideOrganism() {
  $('#organism-card').hidden = true;
  if (!fieldPanel) return;
  fieldPanel.removeFromParent();
  fieldPanel.geometry.dispose();
  fieldPanel.material.map.dispose();
  fieldPanel.material.dispose();
  fieldPanel = null;
}

function organismButtons(organisms) {
  const list = $('#organism-list');
  list.replaceChildren();
  organisms.forEach(organism => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = organism.name;
    button.setAttribute('aria-controls', 'organism-card');
    button.addEventListener('click', () => showOrganism(organism));
    list.append(button);
  });
}
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('visible');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('visible'),2200);}
const ambientMix = {
  cambrian: { gain: .80, cutoff: 460 },
  carboniferous: { gain: .75, cutoff: 680 },
  jurassic: { gain: .72, cutoff: 920 },
  pleistocene: { gain: .70, cutoff: 1240 }
};

function updateAmbientSound() {
  if (!audio) return;
  const mix = ambientMix[current?.id];
  const now = audio.currentTime;
  audio.tone.gain.setTargetAtTime(mix ? 0 : .0346, now, .3);
  audio.current.gain.setTargetAtTime(mix?.gain ?? 0, now, .3);
  audio.ambientFilter.frequency.setTargetAtTime(mix?.cutoff ?? ambientMix.cambrian.cutoff, now, .3);
}

function audioStart() {
  if (!audio) {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) {
      toast('El navegador no permite audio generado.');
      return;
    }
    audio = new Audio();
    const master = audio.createGain();
    master.gain.value = 0;
    master.connect(audio.destination);
    const tone = audio.createGain();
    tone.gain.value = 0;
    tone.connect(master);
    const oscillator = audio.createOscillator();
    oscillator.frequency.value = 72;
    oscillator.connect(tone);
    oscillator.start();

    const length = audio.sampleRate * 6;
    const buffer = audio.createBuffer(1, length, audio.sampleRate);
    const samples = buffer.getChannelData(0);
    let drift = 0;
    for (let i = 0; i < length; i++) {
      drift = .975 * drift + .025 * (Math.random() * 2 - 1);
      const fade = Math.min(1, i / 2400, (length - 1 - i) / 2400);
      const swell = .70 + .24 * Math.sin(i / length * Math.PI * 4);
      samples[i] = drift * fade * swell;
    }
    const flow = audio.createBufferSource();
    flow.buffer = buffer;
    flow.loop = true;
    const lowPass = audio.createBiquadFilter();
    lowPass.type = 'lowpass';
    lowPass.frequency.value = ambientMix.cambrian.cutoff;
    const currentSound = audio.createGain();
    currentSound.gain.value = 0;
    flow.connect(lowPass).connect(currentSound).connect(master);
    flow.start();
    audio.master = master;
    audio.tone = tone;
    audio.current = currentSound;
    audio.ambientFilter = lowPass;
    updateAmbientSound();
  }
  audio.resume();
  audioOn = !audioOn;
  audio.master.gain.setTargetAtTime(audioOn ? .13 : 0, audio.currentTime, .18);
  $('#sound-toggle').setAttribute('aria-label', audioOn ? 'Silenciar sonido' : 'Activar sonido');
  $('#sound-toggle').setAttribute('aria-pressed', String(audioOn));
  $('.sound-state').textContent = audioOn ? 'ON' : 'OFF';
}


const wait = duration => new Promise(resolve => setTimeout(resolve, duration));

async function travel(index) {
  if (transitioning) return;
  const transition = $('#transition');
  transitioning = true;
  transition.classList.add('active');
  hideOrganism();
  try {
    if (!scene.is('vr-mode')) await wait(330);
    const era = eras[index];
    if (era) {
      buildEra(era, index);
      $('#period-kicker').textContent = era.period;
      $('#period-title').textContent = era.title;
      $('#period-date').textContent = era.age;
      $('#period-summary').textContent = era.summary;
      $('#period-fact').textContent = era.fact;
      $('#period-details').open = false;
      $('#scene-caption-text').textContent = era.caption;
      organismButtons(era.animals);
    } else {
      station();
    }

    updateAmbientSound();
    $('#welcome').hidden = Boolean(era);
    $('#destination-panel').hidden = Boolean(era);
    $('#period-card').hidden = !era;
    $('#scene-caption').hidden = !era;
    $('#controls-hint').hidden = !era;
    if (!scene.is('vr-mode')) await wait(100);
  } finally {
    transition.classList.remove('active');
    transitioning = false;
  }
}

function setVRMode(enabled) {
  const cursor = $('#vr-cursor');
  cursor.setAttribute('visible', enabled);
  cursor.setAttribute('raycaster', 'enabled', enabled);
  if (enabled) cursor.setAttribute('cursor', { fuse: true, fuseTimeout: 900 });
  else cursor.removeAttribute('cursor');
  $('#vr-toggle').textContent = enabled ? 'SALIR DE VR' : 'ENTRAR EN VR';
  refreshVRNavigation();
  hideOrganism();
}

function trackDrag() {
  scene.canvas.addEventListener('pointerdown', event => {
    pointerStart = [event.clientX, event.clientY];
    dragged = false;
    if (current?.id === 'cambrian' && event.pointerType === 'mouse') {
      // Refresh the hit before A-Frame records which moving target was pressed.
      const { cursor, raycaster } = $('#mouse-cursor').components;
      cursor?.onMouseMove(event);
      raycaster?.checkIntersections();
    }
  });
  window.addEventListener('pointermove', event => {
    if (!pointerStart) return;
    const [x, y] = pointerStart;
    if (Math.hypot(event.clientX - x, event.clientY - y) > 6) dragged = true;
  });
  window.addEventListener('pointerup', () => { pointerStart = null; });
  window.addEventListener('pointercancel', () => { pointerStart = null; });
}

function start() {
  if (!scene.canvas) {
    showSceneError();
    return;
  }
  destinationButtons();
  station();
  trackDrag();
  $('#begin-button').addEventListener('click', () => travel(0));
  $('#back-button').addEventListener('click', () => travel(-1));
  $('#home-button').addEventListener('click', () => { if (current) return travel(-1); });
  $('#close-organism').addEventListener('click', hideOrganism);
  $('#sound-toggle').addEventListener('click', audioStart);
  $('#vr-toggle').addEventListener('click', async () => {
    try {
      if (scene.is('vr-mode')) await scene.exitVR();
      else if (await navigator.xr?.isSessionSupported('immersive-vr')) await scene.enterVR();
      else toast('Para entrar en VR, abre CRONOS en un navegador con un visor WebXR conectado.');
    } catch {
      toast('No se pudo iniciar la sesión de realidad virtual.');
    }
  });
  scene.addEventListener('enter-vr', () => setVRMode(true));
  scene.addEventListener('exit-vr', () => setVRMode(false));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') hideOrganism();
  });
}

function showSceneError() {
  $('#scene-error').hidden = false;
  $('#begin-button').disabled = true;
  $('#vr-toggle').disabled = true;
  $('#sound-toggle').disabled = true;
}

if (!window.AFRAME) showSceneError();
else if (scene.hasLoaded) start();
else scene.addEventListener('loaded', start, { once: true });
