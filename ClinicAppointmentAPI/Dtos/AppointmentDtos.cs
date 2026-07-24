using System.ComponentModel.DataAnnotations;
using ClinicAppointmentAPI.Models;

namespace ClinicAppointmentAPI.Dtos;

public class CreateAppointmentRequest
{
    [Required]
    public int DoctorId { get; set; }

    [Required]
    public DateTime StartTime { get; set; }

    [Required]
    public DateTime EndTime { get; set; }

    // Required only for Doctor/Admin callers; Patients are taken from the token.
    public int? PatientId { get; set; }
}

public class UpdateAppointmentRequest
{
    [Required]
    public AppointmentStatus Status { get; set; }
}

public class AppointmentResponse
{
    public int Id { get; set; }
    public int PatientId { get; set; }
    public string? PatientName { get; set; }
    public int DoctorId { get; set; }
    public string? DoctorName { get; set; }
    public DateTime StartTime { get; set; }
    public DateTime EndTime { get; set; }
    public string Status { get; set; } = string.Empty;

    // PatientName/DoctorName are populated only when those navs are loaded.
    public static AppointmentResponse From(Appointment a) => new()
    {
        Id = a.Id,
        PatientId = a.PatientId,
        PatientName = a.Patient?.FullName,
        DoctorId = a.DoctorId,
        DoctorName = a.Doctor?.FullName,
        StartTime = a.StartTime,
        EndTime = a.EndTime,
        Status = a.Status.ToString()
    };
}
