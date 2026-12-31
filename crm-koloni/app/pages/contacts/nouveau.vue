<!--
  Création d'un contact client, avec au moins un moyen de le joindre (EF-19).
  Avec ?opportunite=12 dans l'adresse, le contact est rattaché à cette opportunité, puis la page y ramène.
  Accès : tout membre connecté.
-->
<template>
  <UContainer class="py-8 max-w-2xl">
    <div class="mb-4">
      <UButton
        :label="opportuniteId ? 'Retour à l\'opportunité' : 'Retour aux contacts'"
        icon="i-lucide-arrow-left"
        color="neutral"
        variant="ghost"
        :to="pageRetour"
      />
    </div>

    <header class="mb-8">
      <h1 class="text-2xl font-bold text-highlighted">
        Ajouter un contact
      </h1>
      <p class="mt-1 text-sm text-muted">
        Renseignez les informations du nouveau contact client
      </p>
    </header>

    <UForm
      :state="form"
      class="space-y-5"
      @submit="creerContact"
    >
      <CarteTitree
        icon="i-lucide-user-plus"
        title="Informations du contact"
      >
        <section class="grid grid-cols-1 md:grid-cols-2 gap-4">
          <UFormField
            label="Prénom"
            name="prenom"
            required
          >
            <UInput
              v-model="form.prenom"
              placeholder="Prénom"
              class="w-full"
            />
          </UFormField>

          <UFormField
            label="Nom"
            name="nom"
            required
          >
            <UInput
              v-model="form.nom"
              placeholder="Nom"
              class="w-full"
            />
          </UFormField>

          <UFormField
            label="Poste / Fonction"
            name="role"
          >
            <UInput
              v-model="form.role"
              placeholder="Ex. DSI, Commercial..."
              class="w-full"
            />
          </UFormField>

          <UFormField
            label="Entreprise cliente"
            name="entreprise"
          >
            <USelect
              v-model="form.entrepriseId"
              :items="entreprisesDisponibles"
              placeholder="Sélectionner une entreprise"
              class="w-full"
            />
          </UFormField>

          <UFormField
            label="Adresse email"
            name="mail"
          >
            <UInput
              v-model="form.mail"
              type="email"
              placeholder="nom@entreprise.fr"
              class="w-full"
            />
          </UFormField>

          <UFormField
            label="Téléphone"
            name="telephone"
          >
            <UInput
              v-model="form.telephone"
              placeholder="06 00 00 00 00"
              class="w-full"
            />
          </UFormField>

          <UFormField
            label="Lien LinkedIn"
            name="lienLinkedin"
            description="Au moins un mail, un téléphone ou un lien LinkedIn"
            class="col-span-full"
          >
            <UInput
              v-model="form.lienLinkedin"
              placeholder="https://www.linkedin.com/in/..."
              class="w-full"
            />
          </UFormField>
        </section>
      </CarteTitree>

      <footer class="flex items-center justify-end gap-3 pt-4">
        <UButton
          :to="pageRetour"
          variant="ghost"
          color="neutral"
        >
          Annuler
        </UButton>
        <UButton
          type="submit"
          :loading="creation"
          icon="i-lucide-check"
        >
          Créer le contact
        </UButton>
      </footer>
    </UForm>
  </UContainer>
</template>

<script setup lang="ts">
const route = useRoute()
const router = useRouter()
const toast = useToast()

// Lit l'opportunité d'où l'on vient (?opportunite=12), et ignore une valeur qui n'est pas un nombre.
const opportuniteId = computed(() => {
  const valeur = route.query.opportunite
  return typeof valeur === 'string' && /^\d+$/.test(valeur) ? valeur : undefined
})
// Ramène sur la fiche de l'opportunité d'où l'on vient, ou sur la liste des contacts.
const pageRetour = computed(() => (opportuniteId.value ? `/opportunites/${opportuniteId.value}` : '/contacts'))

// Charge les entreprises clientes de la liste déroulante.
const { data: entreprises } = await useFetch<EntrepriseCliente[]>('/api/entreprises', { default: () => [] })
// Propose les entreprises clientes dans la liste déroulante.
const entreprisesDisponibles = computed(() => entreprises.value.map(e => ({ label: e.nom, value: e.id })))

// Contient la saisie ; l'entreprise est facultative.
const form = reactive({
  prenom: '',
  nom: '',
  role: '',
  entrepriseId: undefined as string | undefined,
  mail: '',
  telephone: '',
  lienLinkedin: ''
})

// Montre l'attente sur le bouton pendant l'envoi.
const creation = ref(false)

// Rattache le contact créé à l'opportunité d'où l'on vient ; il reste dans les contacts si le rattachement échoue.
async function rattacherContact(contactId: string) {
  try {
    await $fetch(`/api/opportunites/${opportuniteId.value}/contacts`, { method: 'POST', body: { contactId } })
    toast.add({ title: 'Contact créé et rattaché', color: 'success' })
  } catch (error) {
    const message = (error as { data?: { statusMessage?: string } }).data?.statusMessage
    toast.add({ title: 'Contact créé, mais pas rattaché', description: message, color: 'warning' })
  }
}

// Vérifie le nom et le moyen de contact, crée le contact, puis revient à la page d'où l'on vient.
async function creerContact() {
  if (!form.prenom.trim() || !form.nom.trim()) {
    toast.add({ title: 'Le prénom et le nom sont obligatoires.', color: 'error' })
    return
  }
  if (!form.mail.trim() && !form.telephone.trim() && !form.lienLinkedin.trim()) {
    toast.add({ title: 'Renseignez au moins un mail, un téléphone ou un lien LinkedIn.', color: 'error' })
    return
  }

  creation.value = true
  try {
    const { id } = await $fetch('/api/contacts', { method: 'POST', body: form })
    if (opportuniteId.value) await rattacherContact(id)
    else toast.add({ title: 'Contact créé avec succès', color: 'success' })
    await router.push(pageRetour.value)
  } catch (error) {
    const message = (error as { data?: { statusMessage?: string } }).data?.statusMessage
    toast.add({ title: 'Création impossible', description: message, color: 'error' })
  } finally {
    creation.value = false
  }
}
</script>
