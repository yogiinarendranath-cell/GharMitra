namespace GharMitra.Application.Professionals;

public record ProfessionalProfileDto(
    Guid Id, string FullName, string Email, string PhoneNumber,
    string City, bool IsVerified, bool IsAvailable, decimal Rating, int TotalJobs,
    DateTime? VerifiedAtUtc, string? VerificationNotes);

public record AssignmentDto(
    Guid Id,
    Guid BookingId,
    string BookingNumber,
    string ServiceName,
    string CustomerName,
    string CustomerPhone,
    string AddressLine,
    string City,
    string? Pincode,
    string? Notes,
    DateTime ScheduledStartUtc,
    int DurationMinutes,
    decimal TotalAmount,
    string BookingStatus,
    DateTime AssignedAtUtc,
    DateTime? AcceptedAtUtc,
    DateTime? StartedAtUtc,
    DateTime? CompletedAtUtc,
    bool IsRecurring,
    string? RecurrenceRule,
    int RecurrenceIndex,
    int RecurrenceCount,
    DateTime? SosTriggeredAtUtc,
    string? SosReason,
    DateTime? SosAcknowledgedAtUtc);

public record VerifyProfessionalRequest(string? Notes);

public record EarningsDto(
    decimal TotalEarnings,
    int CompletedJobs,
    decimal ThisMonthEarnings,
    int ThisMonthJobs,
    List<DailyEarningDto> Last7Days);

public record DailyEarningDto(DateTime Date, decimal Amount, int Jobs);

public record AvailabilityRequest(bool IsAvailable);