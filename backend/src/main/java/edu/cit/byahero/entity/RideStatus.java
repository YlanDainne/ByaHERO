package edu.cit.byahero.entity;

/**
 * Trip lifecycle states aligned with SRS FR-5.1 and ERD.
 */
public enum RideStatus {
    SCHEDULED,
    DEPARTING_SOON,
    EN_ROUTE,
    ARRIVED,
    COMPLETED,
    CANCELLED
}
