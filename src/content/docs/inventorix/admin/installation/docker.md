---
title: Docker deployment
description: Run Inventorix from the official Docker image, including a docker-compose example.
sidebar:
  order: 2
---

The recommended way to run Inventorix is the official `noixdev/inventorix` Docker
image. This page covers the `docker run` quickstart, a production `docker-compose`
example, and how the entrypoint waits for the database, runs migrations, and starts
Octane on FrankenPHP.
