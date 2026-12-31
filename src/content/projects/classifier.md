---
title: Chest X-ray classifier
discipline: data
order: 2
summary: Adapting a pretrained image classifier to distinguish two classes of chest X-rays.
tags: [Python, ResNet18, Transfer learning]
cover: ../../assets/covers/xray.png
source: https://github.com/elfudo3/pneumonia_xray_classifier
---

**Transfer learning.** I adapted ResNet18 to work with grayscale images and evaluated it on a rebalanced pneumonia dataset.

The project reports approximately 98% accuracy on 1,812 test images. Class balance affects how to interpret that figure. It describes this experiment only and provides no clinical validation.
