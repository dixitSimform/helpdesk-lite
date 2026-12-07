/// <reference types="vite/client" />

// Day 24 – environment configuration: type the variables so a typo is a compile error
interface ImportMetaEnv {
  readonly VITE_API_URL: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
