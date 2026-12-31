import type { ColumnDef, RowData } from '@tanstack/vue-table'
import { columnVisibilityFeature, rowSortingFeature, tableFeatures } from '@tanstack/vue-table'

export const LIST_TABLE_FEATURES = tableFeatures({ columnVisibilityFeature, rowSortingFeature })

export type ListTableFeatures = typeof LIST_TABLE_FEATURES

export type ListColumn<Row extends RowData> = ColumnDef<ListTableFeatures, Row>
