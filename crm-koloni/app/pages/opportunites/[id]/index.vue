<!--
  Fiche d'une opportunité : elle réunit tout ce qui la concerne et les actions possibles (EF-03, EF-05 à EF-08).
  On y gère aussi les positionnements (EF-15, EF-16), les notes (EF-17), les contacts (EF-19)
  et les profils extérieurs (EF-20). Le fil réunit l'historique des statuts et le journal d'actions (EF-18).
  Accès : tout membre connecté ; les boutons affichés dépendent des droits renvoyés par le serveur.
-->
<template>
  <UContainer class="py-8 max-w-4xl">
    <div class="mb-4">
      <UButton
        label="Retour aux opportunités"
        icon="i-lucide-arrow-left"
        color="neutral"
        variant="ghost"
        to="/opportunites"
      />
    </div>

    <template v-if="opportunite">
      <header class="mb-8 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 class="text-2xl font-bold text-highlighted">
            {{ opportunite.titre }}
          </h1>
          <p class="mt-1 text-sm text-muted">
            Signalée le {{ formaterDate(opportunite.dateSignal) }} par {{ opportunite.apporteur }}
          </p>
        </div>
        <!-- Sur mobile, les boutons et le statut passent à la ligne pour ne pas dépasser de l'écran. -->
        <div class="flex flex-wrap items-center gap-2">
          <UButton
            v-if="opportunite.actionsAutorisees.qualifier"
            label="Qualifier"
            icon="i-lucide-check"
            :loading="qualificationEnCours"
            @click="confirmationQualificationOuverte = true"
          />
          <UButton
            v-if="opportunite.actionsAutorisees.changerStatut"
            label="Changer le statut"
            icon="i-lucide-flag"
            color="neutral"
            variant="outline"
            @click="changementStatutOuvert = true"
          />
          <UButton
            v-if="opportunite.actionsAutorisees.modifier"
            label="Modifier"
            icon="i-lucide-pencil"
            color="neutral"
            variant="outline"
            :to="`/opportunites/${route.params.id}/modifier`"
          />
          <UBadge
            :color="STATUTS_OPPORTUNITE[opportunite.statut]?.couleur"
            variant="solid"
            size="lg"
          >
            {{ opportunite.statut }}
          </UBadge>
        </div>
      </header>

      <FenetreConfirmation
        v-model:open="confirmationQualificationOuverte"
        title="Qualifier l'opportunité"
        description="Elle passera de Signal à Matching et les membres pourront s'y positionner. Cette validation ne pourra pas être annulée."
        confirm-label="Qualifier"
        color="primary"
        @confirmer="qualifier"
      />

      <!-- Après l'enregistrement, la fiche est rechargée : statut, champs de clôture ou de relance, et fil. -->
      <FenetreChangementStatut
        v-model:open="changementStatutOuvert"
        :opportunite="opportunite"
        @modifie="refresh"
      />

      <!-- Après un rattachement, la fiche est rechargée : carte des contacts et fil. -->
      <FenetreAjoutContact
        v-model:open="ajoutContactOuvert"
        :opportunite="opportunite"
        @modifie="refresh"
      />

      <FenetreConfirmation
        v-model:open="retraitContactOuvert"
        title="Retirer le contact"
        :description="`Retirer ${contactARetirer?.prenom} ${contactARetirer?.nom} des contacts de cette opportunité ? Le contact lui-même n'est pas supprimé.`"
        confirm-label="Retirer"
        @confirmer="retirerContact"
      />

      <div class="space-y-5">
        <!-- Une fois le preneur extérieur passé à « Retenu », la fiche est rechargée et ce rappel disparaît. -->
        <RappelIssuePreneur
          :opportunite="opportunite"
          @modifie="refresh"
        />

        <!-- Le résumé et les conditions de la mission ont chacun leur carte (voir blocs). -->
        <CarteTitree
          v-for="bloc in blocs"
          :key="bloc.titre"
          :icon="bloc.icone"
          :title="bloc.titre"
        >
          <dl class="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div
              v-for="champ in bloc.champs"
              :key="champ.label"
            >
              <dt class="text-sm text-muted">
                {{ champ.label }}
              </dt>
              <dd class="font-medium text-highlighted wrap-break-word">
                <!-- Une page du CRM s'ouvre sur place, un site extérieur dans un nouvel onglet. -->
                <ULink
                  v-if="champ.lien"
                  :to="champ.lien"
                  :target="champ.lien.startsWith('/') ? undefined : '_blank'"
                  class="text-highlighted underline underline-offset-4 decoration-dotted hover:text-primary"
                >
                  {{ champ.valeur }}
                </ULink>
                <template v-else>
                  {{ champ.valeur || 'Non renseigné' }}
                </template>
              </dd>
            </div>
          </dl>
        </CarteTitree>

        <CarteTitree
          icon="i-lucide-code"
          title="Technologies"
        >
          <!-- La route trie déjà les technologies, la principale en premier. Chacune mène à sa fiche. -->
          <div
            v-if="opportunite.technologies.length"
            class="flex flex-wrap gap-2"
          >
            <NuxtLink
              v-for="techno in opportunite.technologies"
              :key="techno.id"
              :to="`/technologies/${techno.id}`"
            >
              <UBadge
                :variant="techno.principale ? 'solid' : 'soft'"
                :label="techno.principale ? `${techno.nom} (principale)` : techno.nom"
                trailing-icon="i-lucide-chevron-right"
              />
            </NuxtLink>
          </div>
          <p
            v-else
            :class="CLASSE_MESSAGE_VIDE"
          >
            Aucune technologie renseignée.
          </p>
        </CarteTitree>

        <CarteTitree
          icon="i-lucide-contact"
          title="Contacts clients"
        >
          <template
            v-if="opportunite.actionsAutorisees.gererContacts"
            #actions
          >
            <UButton
              label="Ajouter"
              icon="i-lucide-plus"
              size="sm"
              color="neutral"
              variant="outline"
              @click="ajoutContactOuvert = true"
            />
          </template>
          <ul
            v-if="opportunite.contacts.length"
            class="divide-y divide-default"
          >
            <!-- Chaque contact a sa ligne : lien vers sa fiche, poste, entreprise, moyens de contact et retrait. -->
            <li
              v-for="contact in opportunite.contacts"
              :key="contact.id"
              class="flex items-start justify-between gap-3 py-2 first:pt-0 last:pb-0"
            >
              <div>
                <ULink
                  :to="`/contacts/${contact.id}`"
                  class="font-medium"
                >
                  {{ contact.prenom }} {{ contact.nom }}
                </ULink>
                <p class="text-sm text-muted">
                  {{ [contact.role, contact.entreprise].filter(Boolean).join(' — ') }}
                </p>
                <p class="text-sm text-toned">
                  {{ [contact.mail, contact.telephone].filter(Boolean).join(' · ') }}
                </p>
              </div>
              <UButton
                v-if="opportunite.actionsAutorisees.gererContacts"
                icon="i-lucide-trash-2"
                size="sm"
                color="neutral"
                variant="ghost"
                :aria-label="`Retirer ${contact.prenom} ${contact.nom}`"
                @click="demanderRetraitContact(contact)"
              />
            </li>
          </ul>
          <p
            v-else
            :class="CLASSE_MESSAGE_VIDE"
          >
            Aucun contact rattaché.
          </p>
        </CarteTitree>

        <CarteTitree
          icon="i-lucide-users"
          title="Positionnements"
        >
          <div class="space-y-4">
            <!-- Un seul bouton s'affiche au plus : se positionner, si l'opportunité l'accepte, ou se désister. -->
            <div
              v-if="peutSePositionner || peutSeDesister"
              class="flex gap-2"
            >
              <UButton
                v-if="peutSePositionner"
                label="Se positionner"
                color="primary"
                icon="i-lucide-user-plus"
                :loading="chargementPositionnement"
                @click="sePositionner"
              />
              <UButton
                v-else
                label="Se désister"
                color="neutral"
                variant="outline"
                icon="i-lucide-user-minus"
                :loading="chargementPositionnement"
                @click="seDesister"
              />
            </div>

            <ListePersonnes
              :personnes="personnesPositionnees"
              label="Membres positionnés"
              :categories="ETATS_POSITIONNEMENT"
              :categories-masquees="['Écarté', 'Retiré']"
            />

            <!-- L'administrateur n'a pas ce choix : il revient à l'apporteur et au moteur, qui parlent au client. -->
            <div
              v-if="estApporteurOuMoteur && positionnementsActifs.length"
              class="border-t border-default pt-4 space-y-2"
            >
              <p class="text-sm font-medium text-highlighted">
                Choix des profils présentés au client
              </p>
              <ul class="divide-y divide-default">
                <li
                  v-for="pos in positionnementsActifs"
                  :key="pos.membreId"
                  class="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
                >
                  <div>
                    <span class="font-medium text-highlighted">
                      {{ pos.prenom }} {{ pos.nom }}
                    </span>
                    <span class="ml-2 text-xs text-muted">
                      ({{ pos.etat }})
                    </span>
                  </div>
                  <!-- Un membre retenu ou écarté n'a pas de bouton : l'API refuse de changer son état. -->
                  <UButton
                    v-if="pos.etatCode === 'positionne' || pos.etatCode === 'presente'"
                    :label="pos.etatCode === 'presente' ? 'Retirer des présentés' : 'Présenter au client'"
                    :color="pos.etatCode === 'presente' ? 'neutral' : 'primary'"
                    :variant="pos.etatCode === 'presente' ? 'outline' : 'soft'"
                    size="xs"
                    :icon="pos.etatCode === 'presente' ? 'i-lucide-x' : 'i-lucide-send'"
                    :loading="membreEnCours === pos.membreId"
                    @click="basculerPresente(pos.membreId, pos.etatCode)"
                  />
                </li>
              </ul>
            </div>

            <p
              v-if="!opportunite.positionnements.length"
              :class="CLASSE_MESSAGE_VIDE"
            >
              Aucun membre positionné.
            </p>
          </div>
        </CarteTitree>

        <!-- Après une sollicitation ou un changement d'issue, la fiche est rechargée : carte et fil. -->
        <SollicitationsOpportunite
          :opportunite="opportunite"
          @modifie="refresh"
        />

        <CarteTitree
          icon="i-lucide-notebook-pen"
          title="Notes"
        >
          <ul
            v-if="opportunite.notes.length"
            class="space-y-4"
          >
            <!-- Chaque note donne son auteur, sa date et son contenu, de la plus récente à la plus ancienne. -->
            <li
              v-for="note in opportunite.notes"
              :key="note.id"
            >
              <p class="text-sm text-muted">
                {{ note.auteur }}, le {{ formaterDate(note.date) }}
              </p>
              <p class="whitespace-pre-line text-default">
                {{ note.contenu }}
              </p>
            </li>
          </ul>
          <p
            v-else
            :class="CLASSE_MESSAGE_VIDE"
          >
            Aucune note.
          </p>

          <UForm
            v-if="opportunite.actionsAutorisees.ajouterNote"
            :state="formNote"
            class="mt-6 space-y-3"
            @submit="ajouterNote"
          >
            <UFormField
              label="Ajouter une note"
              name="contenu"
              required
            >
              <UTextarea
                v-model="formNote.contenu"
                :rows="4"
                :maxlength="5000"
                class="w-full"
                placeholder="Partagez une information utile à tous…"
              />
            </UFormField>
            <div class="flex justify-end">
              <UButton
                type="submit"
                icon="i-lucide-send"
                :loading="envoiNote"
                :disabled="!formNote.contenu.trim()"
              >
                Publier la note
              </UButton>
            </div>
          </UForm>
        </CarteTitree>

        <CarteTitree
          icon="i-lucide-history"
          title="Fil de l'opportunité"
        >
          <UTimeline
            v-if="evenements.length"
            :items="evenements"
            size="xs"
          />
          <p
            v-else
            :class="CLASSE_MESSAGE_VIDE"
          >
            Aucun événement.
          </p>
        </CarteTitree>
      </div>
    </template>

    <UAlert
      v-else
      color="neutral"
      variant="subtle"
      icon="i-lucide-circle-help"
      title="Opportunité introuvable"
    />
  </UContainer>
</template>

<script setup lang="ts">
import type { TimelineItem } from '@nuxt/ui'

const route = useRoute()

// Charge la fiche complète, relue après chaque action.
const { data: opportunite, refresh } = await useFetch<OpportuniteDetail | null>(
  () => `/api/opportunites/${route.params.id}`,
  { default: () => null }
)

const toast = useToast()
// Ouvre la fenêtre qui confirme la qualification, puis montre l'attente pendant l'envoi.
const confirmationQualificationOuverte = ref(false)
const qualificationEnCours = ref(false)
// Ouvre la fenêtre de changement de statut.
const changementStatutOuvert = ref(false)

// Qualifie l'opportunité, puis recharge la fiche : statut, qualificateur et fil.
async function qualifier() {
  qualificationEnCours.value = true
  try {
    await $fetch(`/api/opportunites/${route.params.id}/qualification`, { method: 'PATCH' })
    await refresh()
    toast.add({ title: 'Opportunité qualifiée', color: 'success' })
  } catch (error) {
    const message = (error as { data?: { statusMessage?: string } }).data?.statusMessage
    toast.add({ title: 'Qualification impossible', description: message, color: 'error' })
  } finally {
    qualificationEnCours.value = false
  }
}

// Contient la note en cours de saisie.
const formNote = reactive({ contenu: '' })
// Montre l'attente sur le bouton pendant la publication.
const envoiNote = ref(false)

// Publie la note, puis recharge la fiche pour l'afficher en tête de sa carte.
async function ajouterNote() {
  const contenu = formNote.contenu.trim()
  if (!contenu || envoiNote.value) return

  envoiNote.value = true
  try {
    await $fetch(`/api/opportunites/${route.params.id}/notes`, {
      method: 'POST',
      body: { contenu }
    })
    formNote.contenu = ''
    await refresh()
    toast.add({ title: 'Note publiée', color: 'success' })
  } catch (error) {
    const message = (error as { data?: { statusMessage?: string } }).data?.statusMessage
    toast.add({ title: 'Publication impossible', description: message, color: 'error' })
  } finally {
    envoiNote.value = false
  }
}

type ContactOpportunite = OpportuniteDetail['contacts'][number]

// Ouvrent les fenêtres d'ajout et de retrait d'un contact.
const ajoutContactOuvert = ref(false)
const retraitContactOuvert = ref(false)
// Retient le contact dont le retrait attend une confirmation.
const contactARetirer = ref<ContactOpportunite>()

// Retient le contact dont on a cliqué la corbeille, puis ouvre la fenêtre de confirmation.
function demanderRetraitContact(contact: ContactOpportunite) {
  contactARetirer.value = contact
  retraitContactOuvert.value = true
}

// Détache le contact une fois le retrait confirmé, puis recharge la fiche : carte des contacts et fil.
async function retirerContact() {
  const contact = contactARetirer.value
  if (!contact) return
  try {
    await $fetch(`/api/opportunites/${route.params.id}/contacts/${contact.id}`, { method: 'DELETE' })
    await refresh()
    toast.add({ title: 'Contact retiré', color: 'success' })
  } catch (error) {
    const message = (error as { data?: { statusMessage?: string } }).data?.statusMessage
    toast.add({ title: 'Retrait impossible', description: message, color: 'error' })
  }
}

// Donne le style des messages d'une section vide, comme « Aucune note. ».
const CLASSE_MESSAGE_VIDE = 'text-sm text-muted'

// Met un montant en euros, ou ne renvoie rien s'il n'est pas renseigné.
const euros = (montant?: number) => (montant === undefined ? undefined : `${montant} €`)

// Prépare les champs affichés en grille : le résumé, puis les conditions de la mission.
const blocs = computed(() => {
  const o = opportunite.value
  if (!o) return []
  return [
    {
      titre: 'Résumé',
      icone: 'i-lucide-briefcase',
      champs: [
        { label: 'Source', valeur: o.source },
        { label: 'Type de mission', valeur: o.typeMission },
        { label: 'Niveau recherché', valeur: o.niveauRecherche },
        { label: 'Température', valeur: o.temperature },
        // Quand le client final est inconnu, on montre son secteur et sa taille à la place.
        o.clientFinal
          ? { label: 'Client final', valeur: o.clientFinal, lien: `/entreprises/${o.codes.clientFinalId}` }
          : { label: 'Client final (inconnu)', valeur: [o.clientFinalSecteur, o.clientFinalTaille].filter(Boolean).join(', ') },
        { label: 'Apporteur', valeur: o.apporteur },
        ...(o.saisiPar ? [{ label: 'Saisie par', valeur: o.saisiPar }] : []),
        { label: 'Moteur', valeur: o.moteur },
        {
          label: 'Qualification',
          valeur: o.qualifieePar ? `${o.qualifieePar}, le ${formaterDate(o.dateQualification)}` : 'Pas encore qualifiée'
        },
        { label: 'Ouverture à l\'extérieur', valeur: o.dateOuvertureExterieur ? `À partir du ${formaterDate(o.dateOuvertureExterieur)}` : 'Sans objet' },
        // Les champs suivants sont propres à certains statuts : ils n'apparaissent que s'ils sont remplis.
        ...(o.dateRelance ? [{ label: 'Date de relance', valeur: formaterDate(o.dateRelance) }] : []),
        ...(o.raisonPerte ? [{ label: 'Raison de la perte', valeur: o.raisonPerte }] : []),
        ...(o.preneur ? [{ label: 'Preneur', valeur: o.preneur }] : []),
        ...(o.tjmPreneur !== undefined ? [{ label: 'TJM preneur', valeur: euros(o.tjmPreneur) }] : []),
        ...(o.nombreJours !== undefined ? [{ label: 'Nombre de jours', valeur: String(o.nombreJours) }] : []),
        ...(o.dateCloture ? [{ label: 'Date de clôture', valeur: formaterDate(o.dateCloture) }] : [])
      ]
    },
    {
      titre: 'Conditions de la mission',
      icone: 'i-lucide-list-checks',
      champs: [
        { label: 'TJM annoncé', valeur: euros(o.tjmAnnonce) },
        { label: 'TJM client', valeur: euros(o.tjmClient) },
        { label: 'Durée annoncée', valeur: o.dureeAnnonceeMois === undefined ? undefined : `${o.dureeAnnonceeMois} mois` },
        { label: 'Charge', valeur: o.charge },
        { label: 'Ville', valeur: o.ville },
        { label: 'Mode de travail', valeur: o.mode },
        { label: 'Timing', valeur: o.timing },
        { label: 'Mode de candidature', valeur: [o.modeCandidature, o.modeCandidaturePrecision].filter(Boolean).join(' — ') },
        { label: 'Niveau de diffusion', valeur: o.niveauDiffusion },
        { label: 'Lien de l\'annonce extérieure', valeur: o.lienAnnonceExterieure, lien: o.lienAnnonceExterieure }
      ]
    }
  ]
})

// Met les positionnements au format de ListePersonnes : l'état sert de catégorie.
const personnesPositionnees = computed<PersonneListee[]>(() =>
  (opportunite.value?.positionnements ?? []).map(p => ({
    id: p.membreId,
    nom: p.nom,
    prenom: p.prenom,
    mail: p.mail,
    categorie: p.etat
  }))
)

// La route ne donne pas le genre d'un événement : un changement de statut se reconnaît au début de son titre.
const evenements = computed<TimelineItem[]>(() =>
  (opportunite.value?.fil ?? []).map(e => ({
    date: `${formaterDate(e.date)} — ${e.auteur}`,
    title: e.titre,
    description: e.detail,
    icon: e.titre.startsWith('Statut') || e.titre.startsWith('Opportunité publiée') ? 'i-lucide-flag' : 'i-lucide-activity'
  }))
)

// Lit le membre connecté dans la session.
const { user } = useUserSession()

// Montre l'attente pendant que le membre se positionne ou se désiste.
const chargementPositionnement = ref(false)

// Donne l'état du positionnement du membre connecté (code en base), s'il en a un.
const monEtat = computed(() => {
  const membreId = user.value?.id
  return opportunite.value?.positionnements.find(p => p.membreId === membreId)?.etatCode
})

// Un membre désisté peut se positionner à nouveau.
const peutSePositionner = computed(() =>
  (!monEtat.value || monEtat.value === 'retire') && !!opportunite.value?.actionsAutorisees.sePositionner
)

// Une fois le membre retenu ou écarté, la décision revient à l'apporteur ou au moteur.
const peutSeDesister = computed(() => monEtat.value === 'positionne' || monEtat.value === 'presente')

// Positionne le membre connecté (POST) ou le désiste (DELETE), puis recharge la fiche.
async function changerPositionnement(method: 'POST' | 'DELETE') {
  const positionnement = method === 'POST'
  chargementPositionnement.value = true
  try {
    await $fetch(`/api/opportunites/${route.params.id}/positionnement`, { method })
    await refresh()
    toast.add({ title: positionnement ? 'Positionnement enregistré' : 'Désistement enregistré', color: 'success' })
  } catch (error) {
    const message = (error as { data?: { statusMessage?: string } }).data?.statusMessage
    toast.add({ title: positionnement ? 'Positionnement impossible' : 'Désistement impossible', description: message, color: 'error' })
  } finally {
    chargementPositionnement.value = false
  }
}

// Ces deux raccourcis servent aux boutons de la carte des positionnements.
const sePositionner = () => changerPositionnement('POST')
const seDesister = () => changerPositionnement('DELETE')

// Indique si le membre connecté est l'apporteur ou le moteur de l'opportunité.
const estApporteurOuMoteur = computed(() => {
  const membreId = user.value?.id
  const codes = opportunite.value?.codes
  if (!membreId || !codes) return false
  return String(membreId) === String(codes.apporteurId)
    || (codes.moteurId !== undefined && String(membreId) === String(codes.moteurId))
})

// Garde les positionnements des membres qui ne se sont pas désistés.
const positionnementsActifs = computed(() =>
  (opportunite.value?.positionnements ?? []).filter(p => p.etatCode !== 'retire')
)

// Retient le membre dont l'état est en cours d'envoi : seul son bouton montre l'attente.
const membreEnCours = ref<string | null>(null)

// Présente un membre au client, ou le repasse en « Positionné » s'il était déjà présenté.
async function basculerPresente(membreId: string, etatActuel: string) {
  const nouvelEtat = etatActuel === 'presente' ? 'positionne' : 'presente'
  membreEnCours.value = membreId
  try {
    await $fetch(`/api/opportunites/${route.params.id}/positionnements/${membreId}`, {
      method: 'PATCH',
      body: { etat: nouvelEtat }
    })
    await refresh()
    toast.add({
      title: nouvelEtat === 'presente' ? 'Profil présenté au client' : 'Profil repassé en positionné',
      color: 'success'
    })
  } catch (error) {
    const message = (error as { data?: { statusMessage?: string } }).data?.statusMessage
    toast.add({ title: 'Mise à jour impossible', description: message, color: 'error' })
  } finally {
    membreEnCours.value = null
  }
}
</script>
