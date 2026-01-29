import { NodeSDK } from '@opentelemetry/sdk-node';
import { ExpressInstrumentation } from '@opentelemetry/instrumentation-express';
import { MongooseInstrumentation } from '@opentelemetry/instrumentation-mongoose';
import { HttpInstrumentation } from '@opentelemetry/instrumentation-http';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { PrometheusExporter } from '@opentelemetry/exporter-prometheus';
import { diag, DiagConsoleLogger, DiagLogLevel } from '@opentelemetry/api';

// Enable verbose logging for development; silence in production
diag.setLogger(new DiagConsoleLogger(), DiagLogLevel.ERROR);

/**
 * Starts OpenTelemetry instrumentation for the Vita backend. This setup
 * exports traces via OTLP/HTTP to an endpoint such as Tempo and exposes
 * Prometheus metrics on a configurable port. Configuration can be
 * controlled via environment variables:
 *  - OTEL_EXPORTER_OTLP_ENDPOINT: URL of the trace collector.
 *  - OTEL_METRICS_EXPORTER_PORT: Port for Prometheus metrics endpoint.
 */
export async function startTelemetry() {
  const traceExporter = new OTLPTraceExporter({
    url: process.env.OTEL_EXPORTER_OTLP_ENDPOINT || 'http://tempo:4318/v1/traces'
  });
  const metricsPort = parseInt(process.env.OTEL_METRICS_EXPORTER_PORT || '9464', 10);
  const prometheusExporter = new PrometheusExporter({ port: metricsPort });

  const sdk = new NodeSDK({
    traceExporter,
    metricReader: prometheusExporter,
    instrumentations: [
      new HttpInstrumentation(),
      new ExpressInstrumentation(),
      new MongooseInstrumentation()
    ]
  });
  await sdk.start();
  console.log(`[telemetry] OpenTelemetry started (metrics on port ${metricsPort})`);
  return sdk;
}
