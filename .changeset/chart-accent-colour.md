---
'@rookcom/monarch-tokens': patch
'@rookcom/monarch-react': patch
---

Charts: series can use the product accent. `ChartColor` accepts `'accent'` wherever a chart takes a colour, and AreaChart, LineChart, BarChart, StackedBarChart, DonutChart, StackedProportionBar, ChartLegend, ForceGraph and BurndownChart take `palette="accent-first"` to paint the first series in the accent and the rest in the data palette. BarList and FunnelChart gain a `color` prop. The accent is the new `--mn-color-data-accent` token (the brand fill where it meets 3:1 on every chart background, 4.5:1 in high contrast, otherwise the accent strong role; the brand colour is never changed), and overlapping accent areas fill with the flat `--mn-color-accent-subtle` tint. Defaults are unchanged. Time axes now pick labels from their measured width and real position, so the first labels no longer overlap on phone-width charts. Monarch for Android and iOS add `MonarchChartColor` accent, `MonarchChartPalette` and the same axis fix.
