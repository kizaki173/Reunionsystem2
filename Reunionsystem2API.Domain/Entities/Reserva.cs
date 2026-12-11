using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace Reunionsystem2API.Domain.Entities
{
    public class Reserva : EntidadBase
    {
        [Key]
        public int Id { get; set; }

        [Required]
        public DateTime Fecha { get; set; }

        [Required]
        public int EmpleadoId { get; set; }

        [ForeignKey(nameof(EmpleadoId))]
        public Empleado? Empleado { get; set; }

        [Required]
        public int SalaId { get; set; }

        [ForeignKey(nameof(SalaId))]
        public Sala? Sala { get; set; }

        [Required]
        public int HorarioId { get; set; }

        [ForeignKey(nameof(HorarioId))]
        public Horario? Horario { get; set; }

        public override string DescribirEntidad()
        {
            return $"Reserva #{Id} - Fecha: {Fecha:yyyy-MM-dd} (SalaId: {SalaId}, EmpleadoId: {EmpleadoId})";
        }
    }
}