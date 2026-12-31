<!--
  Connexion : la page ouvre la session d'un membre avec son mail et son mot de passe (EF-01).
  Elle mène ensuite à l'accueil, ou au profil si la disponibilité du membre est à confirmer.
  Accès : tout le monde ; un membre déjà connecté est renvoyé à l'accueil.
-->
<template>
  <div class="flex min-h-screen items-center justify-center bg-elevated/30 p-4">
    <UAuthForm
      :schema="schema"
      :fields="fields"
      :loading="loading"
      title="Connexion"
      description="Accédez à votre espace Koloni CRM"
      :submit="{ label: 'Se connecter' }"
      class="w-full max-w-sm"
      @submit="onSubmit"
    >
      <!-- Le titre et la description suffisent : le logo est décoratif. -->
      <template #leading>
        <img
          src="/favicon.png"
          alt=""
          class="mx-auto size-14"
        >
      </template>
    </UAuthForm>
  </div>
</template>

<script setup lang="ts">
import * as z from 'zod'
import type { FormSubmitEvent } from '@nuxt/ui'

definePageMeta({ layout: false })

// Vérifie la saisie avant l'envoi au serveur.
const schema = z.object({
  mail: z.email('Adresse mail invalide'),
  password: z.string().min(1, 'Le mot de passe est requis')
})

// Décrit les champs du formulaire de connexion.
const fields = [
  {
    name: 'mail',
    type: 'text' as const,
    label: 'Adresse mail',
    placeholder: 'vous@exemple.fr',
    required: true
  },
  {
    name: 'password',
    type: 'password' as const,
    label: 'Mot de passe',
    placeholder: 'Votre mot de passe',
    required: true
  }
]

type Schema = z.output<typeof schema>

// Montre l'attente sur le bouton pendant la connexion.
const loading = ref(false)
const toast = useToast()
// Relit la session, pour que l'interface connaisse le membre qui vient de se connecter.
const { refresh } = useAuth()

// Connecte le membre, puis ouvre son profil si sa disponibilité est à confirmer, ou l'accueil sinon.
async function onSubmit(event: FormSubmitEvent<Schema>) {
  loading.value = true
  try {
    const resultat = await $fetch<{ disponibiliteAConfirmer: boolean }>('/api/auth/login', {
      method: 'POST',
      body: event.data
    })
    await refresh()
    await navigateTo(resultat.disponibiliteAConfirmer ? '/profil' : '/')
  } catch (error) {
    const message = (error as { data?: { statusMessage?: string } }).data?.statusMessage
    toast.add({ title: 'Connexion impossible', description: message, color: 'error' })
  } finally {
    loading.value = false
  }
}
</script>
