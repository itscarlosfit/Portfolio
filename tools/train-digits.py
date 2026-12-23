"""From repo root run python tools/train-digits.py path/to/mnist.npz.
Use the MNIST archive at https://storage.googleapis.com/tensorflow/tf-keras-datasets/mnist.npz
Requires numpy and scikit-learn. The browser reads little endian float32 weights.
"""
from pathlib import Path
import sys
import numpy as np
from sklearn.neural_network import MLPClassifier

data = np.load(sys.argv[1])
def features(X):
    return (X.reshape(-1,14,2,14,2).mean((2,4))/255).astype(np.float32).reshape(-1,196)
clf=MLPClassifier(hidden_layer_sizes=(80,),batch_size=128,random_state=23,max_iter=24)
clf.fit(features(data['x_train']),data['y_train'])
print('Test score',clf.score(features(data['x_test']),data['y_test']))
with Path('assets/digits.bin').open('wb') as f:
    for weights,bias in zip(clf.coefs_,clf.intercepts_):
        weights.T.astype('<f4').tofile(f)
        bias.astype('<f4').tofile(f)
