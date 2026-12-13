package edu.cit.byahero.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class DriverProfileUpdateRequest {

    @NotBlank(message = "Driver's license number is required.")
    @Size(max = 80, message = "License number cannot exceed 80 characters.")
    private String licenseNumber;

    @NotBlank(message = "Vehicle OR/CR reference number is required.")
    @Size(max = 80, message = "OR/CR reference cannot exceed 80 characters.")
    private String orCrNumber;

    @NotBlank(message = "Vehicle plate number is required.")
    @Size(max = 30, message = "Plate number cannot exceed 30 characters.")
    private String plateNumber;

    @NotBlank(message = "Vehicle make is required.")
    @Size(max = 60, message = "Vehicle make cannot exceed 60 characters.")
    private String vehicleMake;

    @NotBlank(message = "Vehicle model is required.")
    @Size(max = 60, message = "Vehicle model cannot exceed 60 characters.")
    private String vehicleModel;

    @NotBlank(message = "Vehicle color is required.")
    @Size(max = 40, message = "Vehicle color cannot exceed 40 characters.")
    private String vehicleColor;

    public String getLicenseNumber() {
        return licenseNumber;
    }

    public void setLicenseNumber(String licenseNumber) {
        this.licenseNumber = licenseNumber;
    }

    public String getOrCrNumber() {
        return orCrNumber;
    }

    public void setOrCrNumber(String orCrNumber) {
        this.orCrNumber = orCrNumber;
    }

    public String getPlateNumber() {
        return plateNumber;
    }

    public void setPlateNumber(String plateNumber) {
        this.plateNumber = plateNumber;
    }

    public String getVehicleMake() {
        return vehicleMake;
    }

    public void setVehicleMake(String vehicleMake) {
        this.vehicleMake = vehicleMake;
    }

    public String getVehicleModel() {
        return vehicleModel;
    }

    public void setVehicleModel(String vehicleModel) {
        this.vehicleModel = vehicleModel;
    }

    public String getVehicleColor() {
        return vehicleColor;
    }

    public void setVehicleColor(String vehicleColor) {
        this.vehicleColor = vehicleColor;
    }
}
