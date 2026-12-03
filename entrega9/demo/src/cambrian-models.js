/* Shared glTF assets and Blender animation clips. */
(() => {
  if (!window.AFRAME) return;
  const T = AFRAME.THREE;
  const modelsPath = new URL('../assets/models/', document.currentScript.src);
  const models = new Map();

  function readModel(kind) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = new URL(kind + '.glb.js', modelsPath);
      script.onload = () => {
        script.remove();
        const data = window.cronosModelData?.[kind];
        if (data) {
          delete window.cronosModelData[kind];
          resolve(data);
        } else {
          reject(new Error('El archivo no contiene datos del modelo.'));
        }
      };
      script.onerror = () => {
        script.remove();
        reject(new Error('No se pudo cargar el archivo del modelo.'));
      };
      document.head.append(script);
    });
  }

  function loadModel(kind) {
    if (!models.has(kind)) {
      const load = readModel(kind).then(data => {
        const bytes = Uint8Array.fromBase64
          ? Uint8Array.fromBase64(data)
          : Uint8Array.from(atob(data), character => character.charCodeAt(0));
        return new T.GLTFLoader().parseAsync(bytes.buffer, modelsPath.href);
      }).catch(error => {
        models.delete(kind);
        throw error;
      });
      models.set(kind, load);
    }
    return models.get(kind);
  }

  AFRAME.registerSystem('cronos-models', { load: loadModel });

  const registerModel = name => AFRAME.registerComponent(name, {
    schema: {
      kind: { type: 'string' },
      phase: { type: 'number', default: 0 }
    },
    init() {
      const { kind, phase } = this.data;
      loadModel(kind).then(({ scene, animations }) => {
        if (this.removed) return;
        this.frame = scene.clone(true);
        this.el.setObject3D('fossil', this.frame);
        const fallback = this.el.getObject3D('organism');
        if (fallback) fallback.visible = false;
        if (!animations.length) return;

        this.mixer = new T.AnimationMixer(this.frame);
        this.action = this.mixer.clipAction(animations[0]);
        this.action.play();
        this.action.time = animations[0].duration * phase;
        this.mixer.update(0);
      }).catch(error => console.warn('CRONOS no pudo cargar ' + kind + ':', error));
    },
    tick(time, delta) {
      this.mixer?.update(Math.min(delta / 1000, .1) * (this.playbackRate ?? 1));
    },
    remove() {
      this.removed = true;
      if (!this.frame) return;
      this.mixer?.stopAllAction();
      this.mixer?.uncacheRoot(this.frame);
      this.el.removeObject3D('fossil');
      const fallback = this.el.getObject3D('organism');
      if (fallback) fallback.visible = true;
    }
  });
  registerModel('cronos-cambrian-model');
  registerModel('cronos-carboniferous-model');
  registerModel('cronos-jurassic-model');
  registerModel('cronos-pleistocene-model');
})();
