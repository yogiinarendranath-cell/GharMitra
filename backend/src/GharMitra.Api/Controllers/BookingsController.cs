using System.Security.Claims;
using GharMitra.Application.Bookings;
using GharMitra.Application.Payments;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace GharMitra.Api.Controllers;

[ApiController]
[Route("api/bookings")]
[Authorize(Roles = "Customer")]
public class BookingsController : ControllerBase
{
    private readonly IBookingService _bookings;
    private readonly IPaymentService _payments;

    public BookingsController(IBookingService bookings, IPaymentService payments)
    {
        _bookings = bookings;
        _payments = payments;
    }

    private Guid CurrentUserId =>
        Guid.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);

    [HttpPost]
    public async Task<ActionResult<BookingDto>> Create(
        [FromBody] CreateBookingRequest request,
        CancellationToken ct)
    {
        try
        {
            return Ok(await _bookings.CreateAsync(CurrentUserId, request, ct));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpGet("my")]
    public async Task<ActionResult<List<BookingDto>>> My(CancellationToken ct)
    {
        return Ok(await _bookings.GetMyAsync(CurrentUserId, ct));
    }

    [HttpPost("{id:guid}/cancel")]
    public async Task<ActionResult<BookingDto>> Cancel(
        Guid id,
        [FromBody] CancelBookingRequest request,
        CancellationToken ct)
    {
        try
        {
            return Ok(await _bookings.CancelAsync(
                CurrentUserId, id, request.Reason, ct));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("{id:guid}/refund")]
    public async Task<ActionResult<RefundResultDto>> Refund(
        Guid id,
        [FromBody] RefundRequest request,
        CancellationToken ct)
    {
        try
        {
            var result = await _bookings.RefundAsync(
                CurrentUserId, id, request.Reason, ct);

            if (!result.Success)
                return BadRequest(result);

            return Ok(result);
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(
                new RefundResultDto(false, 0, "error", ex.Message));
        }
    }

    [HttpPost("{id:guid}/sos")]
    public async Task<IActionResult> TriggerSos(
        Guid id,
        [FromBody] SosRequest? request,
        CancellationToken ct)
    {
        try
        {
            await _bookings.TriggerSosAsync(CurrentUserId, id, request?.Reason, ct);
            return Ok(new { message = "SOS alert sent. Admin has been notified." });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    // ─── Payment endpoints (restored) ───

    [HttpPost("{id:guid}/pay")]
    public async Task<ActionResult<PaymentOrderDto>> Pay(
        Guid id,
        CancellationToken ct)
    {
        try
        {
            return Ok(await _payments.CreateOrderAsync(CurrentUserId, id, ct));
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }

    [HttpPost("{id:guid}/verify-payment")]
    public async Task<IActionResult> VerifyPayment(
        Guid id,
        [FromBody] VerifyPaymentRequest request,
        CancellationToken ct)
    {
        try
        {
            var success = await _payments.VerifyPaymentAsync(CurrentUserId, id, request, ct);
            if (!success)
                return BadRequest(new { message = "Payment verification failed." });
            return Ok(new { message = "Payment verified successfully." });
        }
        catch (InvalidOperationException ex)
        {
            return BadRequest(new { message = ex.Message });
        }
    }
}