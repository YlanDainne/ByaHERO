package edu.cit.byahero.dto;

import jakarta.validation.constraints.NotBlank;

public class DriverProfileUpdateRequest {

    @NotBlank(message = "Driver's license number is required.")
    private String licenseNumber;

    @NotBlank(message = "Vehicle OR/CR reference number is required.")
    private String orCrNumber;

    @NotBlank(message = "Vehicle plate number is required.")
    private String plateNumber;

    @NotBlank(message = "Vehicle make is required.")
    private String vehicleMake;

    @NotBlank(message = "Vehicle model is required.")
    private String vehicleModel;

    @NotBlank(message = "Vehicle color is required.")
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
