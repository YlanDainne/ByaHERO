package edu.cit.byahero.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.util.List;

public class RoutePreviewDtos {

    public static class CoordinatePoint {
        @NotNull(message = "Latitude is required.")
        @DecimalMin(value = "-90.0", message = "Latitude must be >= -90.")
        @DecimalMax(value = "90.0", message = "Latitude must be <= 90.")
        private Double lat;

        @NotNull(message = "Longitude is required.")
        @DecimalMin(value = "-180.0", message = "Longitude must be >= -180.")
        @DecimalMax(value = "180.0", message = "Longitude must be <= 180.")
        private Double lng;

        public Double getLat() {
            return lat;
        }

        public void setLat(Double lat) {
            this.lat = lat;
        }

        public Double getLng() {
            return lng;
        }

        public void setLng(Double lng) {
            this.lng = lng;
        }
    }

    public static class RoutePreviewRequest {
        @NotNull(message = "Route points are required.")
        @Size(min = 2, max = 20, message = "Provide between 2 and 20 route points.")
        @Valid
        private List<CoordinatePoint> points;

        public List<CoordinatePoint> getPoints() {
            return points;
        }

        public void setPoints(List<CoordinatePoint> points) {
            this.points = points;
        }
    }

    public record RoutePreviewResponse(
            List<List<Double>> polyline,
            int durationMinutes,
            boolean fallbackUsed,
            String notice
    ) {}
}
