using System.ComponentModel.DataAnnotations;
using ClinicAppointmentAPI.Models;

namespace ClinicAppointmentAPI.Dtos;

public class PatientRequest
{
    [Required]
    public string FullName { get; set; } = string.Empty;

    [Required]
    public string PhoneNumber { get; set; } = string.Empty;

    // Optional: sets/updates the patient's password when provided.
    public string? Password { get; set; }
}

public class PatientResponse
{
    public int Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;

    public static PatientResponse From(Patient p) => new()
    {
        Id = p.Id,
        FullName = p.FullName,
        PhoneNumber = p.PhoneNumber
    };
}
