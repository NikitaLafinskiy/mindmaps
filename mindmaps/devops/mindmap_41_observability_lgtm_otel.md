# Observability: LGTM Stack, OpenTelemetry &amp; PromQL Mindmap

```mermaid
mindmap
  root(("Observability: LGTM Stack &amp; OpenTelemetry"))
    ("LGTM Stack")
      ("LGTM = Loki (log collection), Grafana (visualization), Tempo (distributed tracing), Mimir (long-term metrics storage) — a cohesive open-source observability stack")
    ("OpenTelemetry")
      ("OpenTelemetry: a vendor-neutral data-collection layer/export standard for observability — provides an SDK to collect metrics/traces/logs and expose them on server endpoints, which Prometheus (→ Mimir) or Tempo/Loki can then consume")
      ("OpenTelemetry Collector's 3 components: Receivers (ingest data via the OTLP protocol, define WHERE data comes from), Processors (filter/transform data before export), Exporters (define WHERE data goes)")
    ("Loki &amp; Tempo Querying")
      ("Loki log search: list labels like a metric query, then filter with '|=', e.g. '{license=&quot;com&quot;, deployment_environment=&quot;prod&quot;} |= `1231235` | logfmt'")
      ("Loki→Tempo trace correlation: find the relevant log line in Loki, extract its 'traceId', then query that ID in TempoQL to pull the full distributed trace")
    ("PromQL Concepts")
      ("'increase()' vs 'rate()': increase = total change in a counter over a period (good for LONGER windows, e.g. a month); rate = average per-second change (good for SHORTER windows, e.g. 1-10 minutes)")
      ("'sum(...) by (label)': aggregates metric values sharing a common label into one, e.g. summing all instances' values grouped per-region")
      ("Anomaly detection techniques in Prometheus: z-score calculation (best for roughly normal/diffed distributions) vs absolute/relative threshold comparison (best when a clear SLO already defines 'acceptable')")
```
