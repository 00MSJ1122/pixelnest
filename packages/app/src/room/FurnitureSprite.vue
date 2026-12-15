<script setup lang="ts">
import type { FurnitureType } from './model'
defineProps<{ type: FurnitureType }>()
</script>

<template>
  <svg
    :viewBox="type === 'rug' ? '0 0 96 64' : '0 0 64 64'"
    fill="none"
    shape-rendering="crispEdges"
    aria-hidden="true"
  >
    <template v-if="type === 'desk'">
      <path d="M6 51H58V57H6Z" fill="#493a2d" opacity=".14" />
      <path d="M8 32H56V40H8Z" fill="#674b36" />
      <path d="M5 28H59V35H5Z" fill="#a9784e" />
      <path d="M7 28H57V31H7Z" fill="#d3a574" />
      <path d="M10 39H15V55H10ZM49 39H54V55H49Z" fill="#78533b" />
      <path d="M19 6H44V25H19Z" fill="#384d44" />
      <path d="M22 9H41V21H22Z" fill="#97bb9c" />
      <path d="M24 12H29V14H24ZM24 16H36V18H24Z" fill="#e0edc5" />
      <path d="M30 25H34V28H30Z" fill="#4d6552" />
      <path d="M19 32H43V34H19Z" fill="#ead7ad" />
      <path d="M48 23H53V29H48Z" fill="#e4e2c6" />
      <path d="M53 24H56V27H53" stroke="#e4e2c6" stroke-width="2" />
    </template>
    <template v-else-if="type === 'chair'">
      <path d="M16 52H49V57H16Z" fill="#493a2d" opacity=".15" />
      <path d="M18 9H46V32H18Z" fill="#795b40" />
      <path d="M21 12H43V28H21Z" fill="#b99567" />
      <path d="M17 32H48V42H17Z" fill="#886647" />
      <path d="M20 33H45V38H20Z" fill="#d0ad7a" />
      <path d="M20 41H25V56H20ZM40 41H45V56H40Z" fill="#74543b" />
      <path d="M24 15H27V25H24ZM36 15H39V25H36Z" fill="#d9bb87" />
    </template>
    <template v-else-if="type === 'bookshelf'">
      <path d="M5 55H60V60H5Z" fill="#493a2d" opacity=".14" />
      <path d="M7 5H57V57H7Z" fill="#78533b" />
      <path d="M11 9H53V28H11ZM11 32H53V51H11Z" fill="#463e32" />
      <path d="M13 12H19V28H13Z" fill="#90a379" />
      <path d="M20 11H26V28H20Z" fill="#d69c71" />
      <path d="M28 16H33V28H28Z" fill="#e1c98e" />
      <path d="M35 12H42V28H35Z" fill="#7e9d99" />
      <path d="M45 15H50V28H45Z" fill="#c48370" />
      <path d="M14 36H21V51H14Z" fill="#c59570" />
      <path d="M22 34H29V51H22Z" fill="#a4af83" />
      <path d="M33 43H50V48H33Z" fill="#caba91" />
      <path d="M35 38H48V43H35Z" fill="#7f9b9a" />
      <path d="M13 14H17V16H13ZM21 15H24V17H21Z" fill="#f2e3b8" />
      <path d="M7 28H57V32H7ZM10 56H15V60H10ZM49 56H54V60H49Z" fill="#5f4535" />
    </template>
    <template v-else-if="type === 'plant'">
      <path d="M18 55H48V60H18Z" fill="#493a2d" opacity=".12" />
      <path d="M30 17H34V45H30Z" fill="#527449" />
      <path d="M19 10H29V14H34V25H24V21H19Z" fill="#759260" />
      <path d="M34 20H44V15H51V29H45V34H34Z" fill="#54794c" />
      <path d="M11 28H21V32H30V41H20V37H14V34H11Z" fill="#88a571" />
      <path d="M24 5H31V9H35V16H27V13H24Z" fill="#9ab77d" />
      <path d="M20 42H45V47H20Z" fill="#bb805e" />
      <path d="M23 47H42V58H23Z" fill="#ce9773" />
      <path d="M26 47H30V55H26Z" fill="#e0b18c" />
      <path d="M23 56H42V59H23Z" fill="#a96d50" />
    </template>
    <template v-else-if="type === 'lamp'">
      <path d="M15 55H51V60H15Z" fill="#493a2d" opacity=".12" />
      <path d="M30 20H34V55H30Z" fill="#826b48" />
      <path d="M21 54H44V59H21Z" fill="#735d41" />
      <path d="M22 8H43V13H47V23H51V28H14V23H18V13H22Z" fill="#c5a56d" />
      <path d="M24 10H41V14H44V23H47V25H18V23H21V14H24Z" fill="#f3d99c" />
      <path d="M27 12H31V23H24V16H27Z" fill="#fff0bf" />
      <path d="M37 29H39V37H37Z" fill="#b88a52" />
    </template>
    <template v-else-if="type === 'bed'">
      <path d="M7 55H59V61H7Z" fill="#493a2d" opacity=".13" />
      <path d="M8 4H57V58H8Z" fill="#88684b" />
      <path d="M12 10H53V53H12Z" fill="#f0e5c8" />
      <path d="M16 12H31V23H16ZM35 12H49V23H35Z" fill="#fff7df" />
      <path d="M12 27H53V51H12Z" fill="#8caa8d" />
      <path d="M12 27H53V31H12Z" fill="#bbceb0" />
      <path d="M16 34H20V45H16ZM24 34H28V45H24ZM32 34H36V45H32ZM40 34H44V45H40Z" fill="#9dbb9c" />
      <path d="M8 52H57V57H8ZM10 57H15V61H10ZM49 57H54V61H49Z" fill="#71523b" />
    </template>
    <template v-else-if="type === 'sofa'">
      <path d="M5 53H61V59H5Z" fill="#493a2d" opacity=".13" />
      <path d="M9 20H55V45H9Z" fill="#4e6c56" />
      <path d="M13 23H51V39H13Z" fill="#829e77" />
      <path d="M4 34H13V52H4ZM51 34H60V52H51Z" fill="#63815d" />
      <path d="M13 40H51V52H13Z" fill="#78976d" />
      <path d="M14 40H31V44H14ZM33 40H50V44H33Z" fill="#a0b18a" />
      <path d="M10 52H15V58H10ZM49 52H54V58H49Z" fill="#795b40" />
      <path d="M16 26H27V37H16Z" fill="#d9ba7c" />
      <path d="M40 27H48V37H40Z" fill="#c58f78" />
    </template>
    <template v-else>
      <path d="M7 6H89V58H7Z" fill="#b27e57" />
      <path d="M10 9H86V55H10Z" fill="#d9b98b" />
      <path d="M16 15H80V49H16Z" fill="#ece0b9" />
      <path d="M20 19H76V45H20Z" fill="#b8bd90" />
      <path d="M27 25H69V39H27Z" fill="#d4cea4" />
      <path d="M34 29H62V35H34Z" fill="#a5ad7b" />
      <path
        d="M3 10H7V14H3ZM3 20H7V24H3ZM3 30H7V34H3ZM3 40H7V44H3ZM3 50H7V54H3ZM89 10H93V14H89ZM89 20H93V24H89ZM89 30H93V34H89ZM89 40H93V44H89ZM89 50H93V54H89Z"
        fill="#dfc59b"
      />
    </template>
  </svg>
</template>
