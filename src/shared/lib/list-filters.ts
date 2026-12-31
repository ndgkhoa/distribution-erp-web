interface PagedQuery {
  readonly page?: number
  readonly page_size?: number
}

export function withoutPage<Query extends PagedQuery>(query: Query): Omit<Query, 'page' | 'page_size'> {
  return { ...query, page: undefined, page_size: undefined }
}
