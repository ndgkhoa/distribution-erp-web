import 'vue-router'

declare global {
  interface ImportMetaEnv {
    readonly VITE_API_MODE?: 'mock' | 'http'
  }
}

declare module 'vue-router' {
  interface RouteMeta {
    readonly isPublic?: boolean
    readonly title?: 'dashboard.title' | 'signIn.title' | 'notFound.title'
  }
}
