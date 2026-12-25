// Turns the farm into model.glb files. Opened by scripts/build-model.mjs in a headless browser.
import { useEffect, useRef } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas } from '@react-three/fiber';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { OPTS } from '../src/plan.js';
import Farm from './Farm.jsx';

const save = (name, body) => fetch('/__save/' + name, { method: 'POST', headers: { 'x-save-token': location.hash.slice(1) }, body });
function Export() {
  const refs = useRef({});
  useEffect(() => { (async () => {
    try {
      for (const o of Object.values(OPTS)) {
        const farm = refs.current[o.key].children[0];
        farm.traverse(m => { if (m.isMesh && !m.name) m.name = `${m.parent.name || m.parent.parent.name}_part`; });
        await save(o.model, await new GLTFExporter().parseAsync(farm, { binary: true, onlyVisible: false }));
      }
      await save('done', 'ok');
    } catch (e) { await save('failed', String(e?.stack ?? e)); }
  })(); }, []);
  return Object.values(OPTS).map(o => <group key={o.key} ref={g => { refs.current[o.key] = g; }}><Farm o={o} /></group>);
}
createRoot(document.getElementById('root')).render(<Canvas><Export /></Canvas>);
