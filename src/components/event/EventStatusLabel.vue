<template>
  <span class="event-status-label">
    <slot />
  </span>
</template>

<style scoped>
.event-status-label {
  display: inline-block;
  min-width: 0;
  max-width: 100%;
  padding: 2px 9px;
  overflow: hidden;

  font-size: 11px;
  font-weight: 600;
  line-height: 16px;
  white-space: nowrap;
  text-overflow: ellipsis;
  vertical-align: middle;
  background-color: transparent;
  border: 1px solid currentColor;
  border-radius: 999px;
  cursor: help;
}
</style>
