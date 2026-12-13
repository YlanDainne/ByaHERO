package edu.cit.byahero.controller;

import edu.cit.byahero.dto.RoutePreviewDtos.RoutePreviewRequest;
import edu.cit.byahero.dto.RoutePreviewDtos.RoutePreviewResponse;
import edu.cit.byahero.service.RoutingService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/routing")
public class RoutingController {

    private final RoutingService routingService;

    public RoutingController(RoutingService routingService) {
        this.routingService = routingService;
    }

    @PostMapping("/preview")
    public ResponseEntity<RoutePreviewResponse> previewRoute(@Valid @RequestBody RoutePreviewRequest request) {
        return ResponseEntity.ok(routingService.previewRoute(request.getPoints()));
    }
}
