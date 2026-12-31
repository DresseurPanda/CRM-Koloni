/**
 * Ce fichier regroupe les types des entreprises clientes et des technologies.
 *
 * Il est partagé par l'application et le serveur.
 */

// ObjetCree : désigne une entreprise ou une technologie créée par un formulaire, à compléter ensuite sur sa fiche.
export interface ObjetCree {
  id: string
  nom: string
}

// EntrepriseDetail : décrit la fiche d'une entreprise cliente (GET /api/entreprises/:id).
export interface EntrepriseDetail {
  id: string
  nom: string
  secteur?: string
  taille?: string // ordre de grandeur de l'effectif
  ville?: string // localisation principale
}

// TechnologieDetail : décrit la fiche d'une technologie (GET /api/technologies/:id).
export interface TechnologieDetail {
  id: string
  nom: string
  familleId?: string // famille (ETL, BI…) qui sert au filtre par domaine ; facultative
}

// FamilleTechnologie : décrit une famille de technologies, comme ETL ou BI (GET /api/familles-technologie).
export interface FamilleTechnologie {
  id: string
  nom: string
}
