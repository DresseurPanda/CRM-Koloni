<!--
  MenuApplication : affiche l'en-tête de l'application (logo, titre, navigation, membre connecté, thème et déconnexion).
  Sur mobile, la navigation s'ouvre dans un panneau latéral à gauche.
  L'entrée « Comptes » n'apparaît que pour un administrateur.
  Le composant n'a aucune prop : il lit le membre avec useAuth().
-->
<template>
  <UHeader
    title="CRM Koloni"
    mode="slideover"
    toggle-side="left"
    :menu="{ side: 'left' }"
    :toggle="{ color: 'primary', variant: 'subtle' }"
    :ui="{ title: 'items-center' }"
  >
    <!-- Le logo et le nom de l'application ramènent à l'accueil. -->
    <template #title>
      <img
        src="/favicon.png"
        alt=""
        class="size-7"
      >
      CRM Koloni
    </template>
    <UNavigationMenu
      :items="items"
      :ui="UI_LIENS"
      aria-label="Navigation principale"
    />
    <template #right>
      <InfoUtilisateur v-if="isAuthenticated" />
      <UColorModeButton />
      <UTooltip
        v-if="isAuthenticated"
        text="Se déconnecter"
      >
        <UButton
          icon="i-lucide-log-out"
          color="neutral"
          variant="ghost"
          aria-label="Se déconnecter"
          @click="seDeconnecter"
        />
      </UTooltip>
    </template>
    <!-- Le slot body est le contenu du panneau latéral, visible sur mobile seulement. -->
    <template #body>
      <UNavigationMenu
        :items="items"
        orientation="vertical"
        class="-mx-2.5"
        :ui="UI_LIENS"
        aria-label="Navigation mobile"
      />
    </template>
  </UHeader>
</template>

<script lang="ts" setup>
import type { NavigationMenuItem } from '@nuxt/ui'

// Le menu dépend de la connexion et du rôle du membre.
const { isAuthenticated, isAdmin, logout } = useAuth()

// Ferme la session, puis renvoie à la page de connexion.
async function seDeconnecter() {
  await logout()
  await navigateTo('/connexion/login', { replace: true })
}

// Liste les entrées du menu ; « Comptes » est réservé aux administrateurs.
const items = computed<NavigationMenuItem[]>(() => [
  { label: 'Dashboard', icon: 'i-lucide-layout-dashboard', to: '/' },
  { label: 'Opportunités', icon: 'i-lucide-briefcase', to: '/opportunites' },
  { label: 'Consultants', icon: 'i-lucide-user-search', to: '/consultants' },
  { label: 'Contacts', icon: 'i-lucide-users', to: '/contacts' },
  ...(isAdmin.value ? [{ label: 'Comptes', icon: 'i-lucide-shield', to: '/comptes' }] : [])
])

// Le menu principal et le menu mobile partagent ces classes, pour réagir de la même façon au survol.
const UI_LIENS = { link: 'hover:text-primary', linkLeadingIcon: 'group-hover:text-primary' }
</script>
