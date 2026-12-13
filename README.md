# RAIATA Studio — Plateforme de licences numériques

**Version :** 1.0 — 13 décembre 2026  
**Auteur :** Rénald GRANDJEAN  
**Application :** [https://alyra.raiata.com](https://alyra.raiata.com)  
**Réseau actuel :** Ethereum Sepolia (testnet)

## Présentation

RAIATA Studio développe un système de commercialisation et de gestion de licences numériques reposant sur la blockchain Ethereum et le standard ERC-1155.

L'objectif est de disposer d'une infrastructure réutilisable pour distribuer les licences des futurs logiciels et jeux vidéo de RAIATA Studio, tout en permettant aux utilisateurs de détenir et de transférer leurs licences directement depuis leur portefeuille blockchain.

Les licences peuvent être émises en quantité limitée ou illimitée. Leur prix de référence est exprimé en dollars américains, tandis que les paiements sont effectués en ETH à partir du cours fourni par un oracle Chainlink. Les droits d'administration fonctionnelle sont associés à la possession de tokens Founder.

À terme, cette infrastructure pourra évoluer vers une place de marché ouverte à d'autres créateurs, notamment aux développeurs indépendants, avec des outils de gestion de projets et un marché secondaire de licences transférables. Ces fonctionnalités ne sont pas encore opérationnelles dans la version 1.0.

La première version du système a été développée dans le cadre de la formation Alyra (certification RNCP39717 — Bloc 2). Elle constitue le socle technique des futurs développements de RAIATA Studio.

L'application est accessible publiquement depuis le 10 décembre 2026. La version 1.0 fonctionne sur Ethereum Sepolia, sans utilisation d'ETH du réseau principal. Une exploitation commerciale réelle nécessitera des validations techniques, réglementaires et de sécurité complémentaires.

## Documentation

- [Spécifications fonctionnelles et techniques](./Specifications_projet_Alyra.md)
- [Roadmap — Historique des réalisations, travaux reportés et évolutions](./ROADMAP.md)

## Architecture

| Contrat | Responsabilité |
| --- | --- |
| RaiataAssets | Gestion des actifs ERC-1155, des plafonds d'émission et des permissions d'émission |
| RaiataOracle | Validation du cours ETH/USD et conversion monétaire |
| RaiataShop | Commercialisation, administration des ventes et gestion des recettes |

La séparation des responsabilités facilite la maintenance, la réutilisation et les tests de chaque contrat. La version actuelle repose sur un ensemble de trois contrats pour un projet et son catalogue de licences.

Le front-end Next.js communique avec les smart contracts via Ethers.js. Les consultations sont effectuées via un fournisseur RPC et les transactions sont signées par l'utilisateur dans MetaMask. Aucune clé privée n'est stockée dans le front-end.

Les déploiements et la configuration initiale sont automatisés avec Hardhat Ignition. Le réseau local Hardhat utilise un oracle simulé, tandis que Sepolia utilise un flux de prix Chainlink.

## Actifs numériques

| Token ID | Actif | Émission dans la configuration actuelle | Prix unitaire de référence |
| --- | --- | --- | --- |
| 0 | Founder | 1 token émis au déploiement | Non commercialisé |
| 1 | Standard | Illimitée | 20 USD |
| 2 | Collector | Limitée à 100 émissions | 50 USD |

Les licences Standard et Collector sont transférables. Le plafond de l'édition Collector repose sur le nombre de tokens historiquement émis : la destruction d'un token ne restaure pas la capacité d'émission. Les tokens Founder confèrent les droits d'administration prévus par les contrats.

Les métadonnées et les visuels sont référencés par des URI IPFS inscrites dans le contrat ERC-1155. Les ressources sont épinglées sur un nœud IPFS local. Le front-end utilise des copies embarquées des visuels pour garantir leur affichage indépendamment de la disponibilité de ce nœud. La réplication distante et la récupération dynamique des métadonnées restent à intégrer.

## Fonctionnalités de la version 1.0

| Espace | Fonctionnalités | État |
| --- | --- | --- |
| Home | Présentation de la plateforme et accès au premier projet | Disponible |
| Shop | Catalogue, prix USD/ETH, actualisation automatique du cours, statistiques d'émission, achats simples et multiples | Disponible ; parcours d'achat validé sur Sepolia |
| Inventory | Consultation des soldes, transfert et destruction des tokens | Validé sur Sepolia |
| Founder | Administration des ventes, pause de la boutique, paramètres de l'oracle et retrait des recettes | Parcours principal validé ; modification effective des paramètres de l'oracle à vérifier intégralement |
| Download | Espace prévu pour les téléchargements des logiciels et jeux | Préparé ; distribution et contrôle des licences dans les logiciels à intégrer |
| Voting | Calcul indicatif du pouvoir de vote à partir des soldes réels | Navigation désactivée ; gouvernance non implémentée |

La boutique consulte les données on-chain toutes les 30 secondes et affiche le cours ETH/USD validé par RaiataOracle, la dernière mise à jour du flux et le compte à rebours avant la prochaine lecture. Cette fréquence de consultation est indépendante de la fréquence de publication des données par Chainlink.

Les montants sont présentés avec deux décimales en USD et six en ETH, sans perte de précision pour les transactions. Le stock, les émissions historiques et les quantités en circulation sont issus des smart contracts.

Les espaces de gestion de projets tiers et de marché secondaire sont présentés comme des évolutions futures. Les transferts de licences sont déjà opérationnels, mais aucun mécanisme de revente n'est intégré à la plateforme.

## Stack technique

- Solidity, OpenZeppelin et ERC-1155
- Chainlink
- Hardhat 3 et Hardhat Ignition
- Mocha et Chai
- Ethers.js et TypeScript
- Next.js et CSS Modules
- MetaMask
- IPFS
- Ethereum Sepolia
- Git et GitHub
- Vercel

## Organisation du projet

| Dossier | Contenu |
| --- | --- |
| `blockchain/` | Smart contracts, tests, scripts et configuration des déploiements |
| `blockchain/ignition/` | Modules et paramètres de déploiement, historique du déploiement Sepolia |
| `frontend/` | Application web Next.js, interfaces utilisateur et intégration blockchain |

Les historiques des déploiements locaux temporaires sont exclus du versionnement Git. Les artefacts et le journal du déploiement Sepolia sont conservés dans le dépôt.

## Tests et qualité

Les smart contracts sont validés par des tests automatisés avec Mocha et Chai.

- 146 tests automatisés réussis lors de la validation de référence.
- 100 % de couverture des lignes et des instructions, confirmés le 13 décembre 2026.
- Compilation Solidity réussie après simplification des NatSpec, sans modification de la logique métier.

Depuis le dossier `blockchain` :

```bash
npm run build
npm run test
npm run coverage
```

### Validation fonctionnelle sur Sepolia

Les opérations suivantes ont été vérifiées manuellement depuis le front-end en environnement de développement :

- Connexion MetaMask et reconnaissance des droits Founder.
- Consultation du catalogue et conversion USD/ETH via l'oracle.
- Achat d'une licence Standard et achat multiple de licences Collector.
- Actualisation de l'inventaire, transfert et destruction de licences.
- Activation et désactivation des ventes par produit.
- Pause et reprise de la boutique.
- Retrait des recettes vers le portefeuille Treasury.

L'accès à l'espace Founder a également été validé depuis l'application publiée sur son domaine personnalisé. Une nouvelle validation complète de la version 1.0 hébergée reste à effectuer après sa publication.

### Vérifications du front-end

- `npm audit` : aucune vulnérabilité signalée lors de la vérification des dépendances du front-end le 10 décembre 2026.
- ESLint : 0 erreur et 0 avertissement le 13 décembre 2026.
- Build Next.js local réussi le 13 décembre 2026.
- Premier build et déploiement Vercel réussis le 10 décembre 2026.

Depuis le dossier `frontend` :

```bash
npm ci
npm run lint
npm run build
npm run dev
```

ESLint 9 est temporairement conservé pour assurer la compatibilité avec les plugins de la version actuelle de Next.js. Un override de la dépendance transitive `ws` d'Ethers.js a été appliqué pour corriger une vulnérabilité signalée par npm audit. Ces choix devront être réévalués lors des mises à jour des dépendances.

La couverture de code et l'absence de vulnérabilité signalée par npm audit ne garantissent pas l'absence de failles. Aucun audit de sécurité indépendant n'a encore été réalisé.

## Déploiement

Réseau cible actuel : **Ethereum Sepolia — Chain ID 11155111**.

Date de déploiement des smart contracts : 10 décembre 2026.

| Contrat | Adresse |
| --- | --- |
| RaiataAssets | [`0xd50DeB26A5BE4aA164Eb5F304e533D9643b18886`](https://sepolia.etherscan.io/address/0xd50DeB26A5BE4aA164Eb5F304e533D9643b18886) |
| RaiataOracle | [`0x1bec40a6c0b20f8572147F762Dbdef57FEaEDD04`](https://sepolia.etherscan.io/address/0x1bec40a6c0b20f8572147F762Dbdef57FEaEDD04) |
| RaiataShop | [`0xe2aEbD6dC07D14512ABf24a1b201Cc3795a58e1A`](https://sepolia.etherscan.io/address/0xe2aEbD6dC07D14512ABf24a1b201Cc3795a58e1A) |

Application : [https://alyra.raiata.com](https://alyra.raiata.com)

Adresse alternative Vercel : [https://alyra-raiata.vercel.app](https://alyra-raiata.vercel.app)

Le front-end est hébergé sur Vercel et déployé depuis le dépôt GitHub, avec `frontend/` comme répertoire racine du projet Vercel. Le sous-domaine personnalisé est configuré chez OVHcloud.

Le déploiement Sepolia du 10 décembre reste la référence. Les NatSpec ont été simplifiées depuis ce déploiement, sans modification du code exécutable. Pour vérifier le bytecode et ses métadonnées, il convient de conserver les sources et les artefacts exacts du déploiement initial.

Un environnement Hardhat local (Chain ID 31337) est également disponible pour le développement et les tests. Il nécessite un nœud et un déploiement locaux actifs, ainsi qu'une configuration des adresses correspondantes. Il ne constitue pas un réseau public accessible aux visiteurs du site.

## Licence

MIT
