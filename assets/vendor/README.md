The portfolio serves a local subset of Three.js r180. No build step is needed
to run the site. To regenerate the module, run the following in an empty
directory and copy the two output files into this folder.

```sh
npm install --no-save three@0.180.0 esbuild@0.25.12
cat > camera.js <<'JS'
export {PerspectiveCamera} from 'three/src/cameras/PerspectiveCamera.js';
export {Vector3} from 'three/src/math/Vector3.js';
export {Matrix4} from 'three/src/math/Matrix4.js';
export {Euler} from 'three/src/math/Euler.js';
JS
./node_modules/.bin/esbuild camera.js --bundle --format=esm --minify --outfile=three-camera.js
cp node_modules/three/LICENSE three-LICENSE.txt
```
