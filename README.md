# Commercialisation de licences numériques sur blockchain

Projet réalisé dans le cadre de la formation Alyra.
Certification RNCP39717 — Bloc 2.

**Auteur :** Rénald GRANDJEAN

## Présentation

Ce projet est une preuve de concept permettant de commercialiser des licences numériques sous la forme de tokens ERC-1155.

Les licences sont transférables et peuvent être émises en quantité limitée ou illimitée. Leur prix est exprimé en dollars américains, tandis que les paiements sont effectués en ETH grâce à un oracle Chainlink.

Les droits d'administration fonctionnelle sont associés à la possession de tokens Founder.

L'objectif est également de disposer d'un socle technique générique et réutilisable pour de futurs projets.

## Documentation

- [Spécifications fonctionnelles et techniques](./Specifications_projet_Alyra.md)

## Architecture

| Contrat      | Responsabilité                                                       |
| ------------ | -------------------------------------------------------------------- |
| RaiataAssets | Gestion des actifs ERC-1155 et des permissions d'émission            |
| RaiataOracle | Validation du cours ETH/USD et conversion monétaire                  |
| RaiataShop   | Commercialisation, administration des ventes et gestion des recettes |

## Stack technique

- Solidity
- OpenZeppelin
- Chainlink
- Hardhat 3
- Hardhat Ignition
- Ethers.js
- TypeScript
- Next.js
- Ethereum Sepolia

## Tests

Les smart contracts sont validés par des tests automatisés avec Mocha et Chai.

Résultats actuels :

- 146 tests réussis.
- 100 % de couverture des lignes.
- 100 % de couverture des instructions.

Exécution des tests depuis le dossier blockchain :

```bash
npx hardhat test
```

Mesure de la couverture :

```bash
npx hardhat test --coverage
```

La couverture de code ne constitue pas une garantie d'absence de vulnérabilités.

## Roadmap

### Jalon 1 — Jeudi 10 décembre 2026

Objectif : démonstration fonctionnelle du projet.

- [x] Architecture des smart contracts
- [x] Développement des smart contracts
- [x] Tests automatisés et couverture du code
- [x] Documentation NatSpec
- [x] Spécifications fonctionnelles et techniques
- [ ] Modules de déploiement Hardhat Ignition
- [ ] Déploiement et configuration des contrats
- [ ] Connexion du portefeuille
- [ ] Consultation du catalogue et des prix
- [ ] Achat et consultation des actifs possédés
- [ ] Interface d'administration Founder
- [ ] Première validation de bout en bout

### Jalon 2 — Dimanche 13 décembre 2026

Objectif : finalisation du projet de certification.

- [ ] Finalisation des fonctionnalités du front-end
- [ ] Gestion des erreurs et des états de transaction
- [ ] Amélioration de l'interface et de l'expérience utilisateur
- [ ] Adaptation aux écrans desktop et mobile
- [ ] Déploiement définitif sur Sepolia
- [ ] Mise en ligne du front-end
- [ ] Validation complète du parcours utilisateur
- [ ] Validation complète du parcours Founder
- [ ] Vérification de la procédure de déploiement
- [ ] Finalisation du README et de la documentation
- [ ] Préparation des éléments attendus pour la certification

### Bonus — Avant la soutenance

- [ ] Application Unity de démonstration
- [ ] Authentification par portefeuille blockchain
- [ ] Vérification des droits associés aux licences ERC-1155
- [ ] Démonstration du gain et de la perte des droits d'utilisation

### Hors certification — Avant une mise en production

- [ ] Tests de sécurité complémentaires, notamment de réentrance
- [ ] Analyse statique et tests avancés
- [ ] Audit de sécurité indépendant
- [ ] Validation des conditions de déploiement sur le réseau principal

## Déploiement

Réseau cible : Ethereum Sepolia.

Les adresses des contrats et le lien vers l'application seront renseignés après le déploiement.

## Licence

MIT
