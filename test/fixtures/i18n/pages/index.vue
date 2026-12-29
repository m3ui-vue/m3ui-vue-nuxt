<template>
  <div>
    <MPagination :page="1" :per-page="10" :total="50" />
    <button v-for="code in (['en', 'fr', 'es'] as const)" :id="code" :key="code" @click="setLocale(code)">{{ code }}</button>
  </div>
</template>

<script setup lang="ts">
const { setLocale } = useI18n()
</script>
