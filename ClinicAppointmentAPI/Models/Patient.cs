namespace ClinicAppointmentAPI.Models;

public class Patient
{
    public int Id { get; set; }
    public string FullName { get; set; } = string.Empty;
    public string PhoneNumber { get; set; } = string.Empty;
    public string PasswordHash { get; set; } = string.Empty;

    // Navigation
    public ICollection<Appointment> Appointments { get; set; } = new List<Appointment>();
}
