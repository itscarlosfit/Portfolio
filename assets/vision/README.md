The object detector loads locally on demand. The model is TensorFlow's COCO-SSD
SSDLite MobileNet V2, distributed under the Apache 2.0 license (LICENSE.txt).

- https://storage.googleapis.com/tfjs-models/savedmodel/ssdlite_mobilenet_v2/model.json and its five weight shards
- https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.22.0/dist/tf.min.js
- https://cdn.jsdelivr.net/npm/@tensorflow-models/coco-ssd@2.2.3/dist/coco-ssd.min.js

The separate handwriting model is trained with tools/train-digits.py using
MNIST by Yann LeCun, Corinna Cortes and Christopher J.C. Burges.
- https://cdn.jsdelivr.net/npm/@tensorflow/tfjs-backend-wasm@4.22.0/dist/ (WebAssembly backend)
