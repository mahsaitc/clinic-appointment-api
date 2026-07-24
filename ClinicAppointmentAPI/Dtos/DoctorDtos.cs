using System.ComponentModel.DataAnnotations;
using ClinicAppointmentAPI.Models;

namespace ClinicAppointmentAPI.Dtos;

public class DoctorRequest
{
    [Required]
    public string FullName { get; set; } = string.Empty;

    [Required]
    public string Specialty { get; set; } = string.Empty;
}

public class DoctorResponse
{
    public int Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string Specialty { get; set; } = string.Empty;

    public static DoctorResponse From(Doctor d) => new()
    {
        Id = d.Id,
        FullName = d.FullName,
        Specialty = d.Specialty
    };
}
