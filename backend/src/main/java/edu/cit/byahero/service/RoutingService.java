package edu.cit.byahero.service;

import com.fasterxml.jackson.databind.JsonNode;
import edu.cit.byahero.dto.RoutePreviewDtos.CoordinatePoint;
import edu.cit.byahero.dto.RoutePreviewDtos.RoutePreviewResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.stream.Collectors;

/**
 * Proxies road routing previews to OSRM with explicit connect/read timeouts,
 * backend error logging, and a deterministic Haversine fallback.
 */
@Service
public class RoutingService {

    private static final Logger log = LoggerFactory.getLogger(RoutingService.class);

    private final String osrmBaseUrl;
    private final int connectTimeoutMs;
    private final int readTimeoutMs;
    private RestClient restClient;

    public RoutingService(
            @Value("${app.routing.osrm-base-url:https://router.project-osrm.org}") String osrmBaseUrl,
            @Value("${app.routing.connect-timeout-ms:4000}") int connectTimeoutMs,
            @Value("${app.routing.read-timeout-ms:4000}") int readTimeoutMs) {
        this.osrmBaseUrl = osrmBaseUrl == null ? "" : osrmBaseUrl.replaceAll("/+$", "");
        this.connectTimeoutMs = connectTimeoutMs;
        this.readTimeoutMs = readTimeoutMs;
    }

    private RestClient getRestClient() {
        if (restClient == null) {
            SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
            factory.setConnectTimeout(connectTimeoutMs);
            factory.setReadTimeout(readTimeoutMs);
            restClient = RestClient.builder().requestFactory(factory).build();
        }
        return restClient;
    }

    public RoutePreviewResponse previewRoute(List<CoordinatePoint> points) {
        if (osrmBaseUrl.isBlank()) {
            return fallbackResponse(points, "Road routing URL is not configured; using direct route estimate.");
        }

        String coordsParam = points.stream()
                .map(p -> String.format(Locale.US, "%.6f,%.6f", p.getLng(), p.getLat()))
                .collect(Collectors.joining(";"));
        String url = String.format(
                "%s/route/v1/driving/%s?overview=full&geometries=geojson",
                osrmBaseUrl,
                coordsParam);

        try {
            JsonNode body = getRestClient().get()
                    .uri(url)
                    .retrieve()
                    .body(JsonNode.class);

            JsonNode routes = body != null ? body.get("routes") : null;
            if (routes != null && routes.isArray() && !routes.isEmpty()) {
                JsonNode first = routes.get(0);
                JsonNode coordsNode = first.path("geometry").path("coordinates");
                if (coordsNode.isArray() && !coordsNode.isEmpty()) {
                    List<List<Double>> latLngs = new ArrayList<>();
                    for (JsonNode pair : coordsNode) {
                        if (pair.isArray() && pair.size() >= 2) {
                            latLngs.add(List.of(pair.get(1).asDouble(), pair.get(0).asDouble()));
                        }
                    }
                    if (latLngs.size() >= 2) {
                        double durationSeconds = first.path("duration").asDouble(900);
                        int durationMinutes = Math.max(5, (int) Math.round(durationSeconds / 60.0));
                        return new RoutePreviewResponse(latLngs, durationMinutes, false, null);
                    }
                }
            }
            log.warn("OSRM returned empty or malformed route payload for {}", coordsParam);
        } catch (Exception ex) {
            log.error("OSRM routing request failed ({}): {}", url, ex.getMessage());
        }

        return fallbackResponse(
                points,
                "Live road routing service is currently unavailable; using direct path estimate.");
    }

    private RoutePreviewResponse fallbackResponse(List<CoordinatePoint> points, String notice) {
        List<List<Double>> fallbackPoints = points.stream()
                .map(p -> List.of(p.getLat(), p.getLng()))
                .toList();

        double totalKm = 0.0;
        for (int i = 1; i < points.size(); i++) {
            totalKm += haversineKm(points.get(i - 1), points.get(i));
        }
        int estimatedMins = Math.max(8, (int) Math.round((totalKm / 22.0) * 60.0));
        return new RoutePreviewResponse(fallbackPoints, estimatedMins, true, notice);
    }

    private double haversineKm(CoordinatePoint a, CoordinatePoint b) {
        double earthRadiusKm = 6371.0;
        double dLat = Math.toRadians(b.getLat() - a.getLat());
        double dLng = Math.toRadians(b.getLng() - a.getLng());
        double lat1 = Math.toRadians(a.getLat());
        double lat2 = Math.toRadians(b.getLat());
        double h = Math.pow(Math.sin(dLat / 2), 2)
                + Math.cos(lat1) * Math.cos(lat2) * Math.pow(Math.sin(dLng / 2), 2);
        return 2 * earthRadiusKm * Math.asin(Math.sqrt(h));
    }
}
