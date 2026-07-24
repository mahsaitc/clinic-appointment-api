namespace ClinicAppointmentAPI.Models;

public enum AppointmentStatus
{
    Pending,
    Confirmed,
    Cancelled
}

public class Appointment
{
    public int Id { get; set; }
    public int PatientId { get; set; }
    public int DoctorId { get; set; }
    public DateTime StartTime { get; set; }
    public DateTime EndTime { get; set; }
    public AppointmentStatus Status { get; set; } = AppointmentStatus.Pending;

    // Navigation
    public Patient? Patient { get; set; }
    public Doctor? Doctor { get; set; }
}
