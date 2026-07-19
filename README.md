# Newsletter IA Manager - SvelteKit solution


## TROUBLESHOOTING

> Docker Desktop Problem with MAC

```bash
 => ERROR [internal] load metadata for docker.io/library/node:22-slim                                          0.8s
------
 > [internal] load metadata for docker.io/library/node:22-slim:
------
Dockerfile:1

--------------------

   1 | >>> FROM node:22-slim

   2 |     

   3 |     WORKDIR /app

--------------------

failed to solve: error getting credentials - err: exec: "docker-credential-desktop": executable file not found in $PATH, out: ``
````

> nano ~/.docker/config.json

```bash
# Change credsStore from "Desktop" to ""
...
    "credsStore": "",
...
````
