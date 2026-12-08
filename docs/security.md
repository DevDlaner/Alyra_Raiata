# Sécurité — RAIATA

## 1. Audit des dépendances

**Date :** 8 décembre 2026

### Méthodologie

Un audit des dépendances npm a été réalisé dès l'initialisation de l'environnement de développement, avant l'implémentation des smart contracts.

Les vulnérabilités détectées ont été analysées afin d'identifier leur origine, leur impact et les possibilités de correction sans compromettre la stabilité de l'environnement technique.

### Résultats

| Sévérité | Audit initial | Après correction |
| -------- | ------------: | ---------------: |
| Critical |             0 |                0 |
| High     |            16 |               13 |
| Moderate |             5 |                3 |
| Low      |             0 |                0 |
| Total    |            21 |               16 |

### Corrections apportées

Des overrides ciblés ont été configurés dans le fichier `blockchain/package.json` :

- `ws` : version 8.23.1 pour Ethers.js.
- `glob` : version 14.0.6 pour Mocha.
- `minimatch` : version 11.0.10 pour Mocha.

Ces corrections permettent de conserver les versions des dépendances principales tout en corrigeant plusieurs vulnérabilités transitives.

### Risques résiduels

Deux avis de sécurité restent actifs :

- **Zod — GHSA-mrhx-c7xc-m3w5 :** risque de déni de service par saturation de la mémoire. La correction nécessite une migration vers Zod 4, dont la compatibilité avec l'environnement Hardhat actuel n'est pas établie.
- **Glob — GHSA-c6wh-w8c3-cv3g :** contournement de certains motifs d'exclusion. La correction nécessite une migration majeure de la dépendance utilisée par TypeChain.

Ces risques concernent actuellement les outils de développement.

### Décision technique

Les corrections automatiques impliquant des rétrogradations ou des changements majeurs potentiellement incompatibles n'ont pas été appliquées.

Les risques résiduels sont temporairement acceptés dans le cadre du développement local et du déploiement sur le réseau de test Sepolia.

Une nouvelle évaluation sera effectuée avant tout déploiement en production.

### Actions de suivi

- Valider les overrides par des tests unitaires et d'intégration.
- Surveiller les mises à jour de sécurité des dépendances.
- Réaliser un audit indépendant des dépendances du front-end.
- Réévaluer régulièrement les risques résiduels.
- Conserver les fichiers de verrouillage des dépendances dans Git.
