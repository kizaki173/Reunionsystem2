using AutoMapper;
using Reunionsystem2API.Application.Contract;
using Reunionsystem2API.Application.DTOs;
using Reunionsystem2API.Domain.Entities;
using Reunionsystem2API.Domain.Interfaces;

namespace Reunionsystem2API.Application.Services
{
    public class SalaService : ISalaService
    {
        private readonly IRepository<Sala> _salaRepository;
        private readonly IMapper _mapper;

        public SalaService(IRepository<Sala> salaRepository, IMapper mapper)
        {
            _salaRepository = salaRepository;
            _mapper = mapper;
        }

        public async Task<IEnumerable<SalaResponseDto>> GetAllSalasAsync()
        {
            var salas = await _salaRepository.GetAllAsync();
            return _mapper.Map<IEnumerable<SalaResponseDto>>(salas);
        }

        public async Task<SalaResponseDto?> GetSalaByIdAsync(int id)
        {
            var sala = await _salaRepository.GetByIdAsync(id);
            if (sala == null) return null;
            return _mapper.Map<SalaResponseDto>(sala);
        }

        public async Task<IEnumerable<SalaResponseDto>> BuscarSalasAsync(string nombre)
        {
            var salas = await _salaRepository.GetAllAsync();
            var filtradas = salas.Where(s =>
                !string.IsNullOrWhiteSpace(nombre) &&
                s.Nombre.Contains(nombre.Trim(), StringComparison.OrdinalIgnoreCase));

            return _mapper.Map<IEnumerable<SalaResponseDto>>(filtradas);
        }

        public async Task<IEnumerable<SalaResponseDto>> BuscarSalasAsync(string nombre, int capacidadMinima)
        {
            var salas = await _salaRepository.GetAllAsync();
            var filtradas = salas.Where(s =>
                (string.IsNullOrWhiteSpace(nombre) || s.Nombre.Contains(nombre.Trim(), StringComparison.OrdinalIgnoreCase)) &&
                s.Capacidad >= capacidadMinima);

            return _mapper.Map<IEnumerable<SalaResponseDto>>(filtradas);
        }

        public async Task<SalaResponseDto> CreateSalaAsync(SalaCreateDto salaCreateDto)
        {
            if (string.IsNullOrWhiteSpace(salaCreateDto.Nombre))
            {
                throw new ArgumentException("El nombre de la sala es obligatorio.");
            }

            var sala = _mapper.Map<Sala>(salaCreateDto);
            await _salaRepository.AddAsync(sala);
            await _salaRepository.SaveChangesAsync();

            return _mapper.Map<SalaResponseDto>(sala);
        }

        public async Task<SalaResponseDto?> UpdateSalaAsync(int id, SalaCreateDto salaUpdateDto)
        {
            if (string.IsNullOrWhiteSpace(salaUpdateDto.Nombre))
            {
                throw new ArgumentException("El nombre de la sala es obligatorio.");
            }

            if (salaUpdateDto.Capacidad <= 0)
            {
                throw new ArgumentException("La capacidad de la sala debe ser mayor a 0.");
            }

            if (string.IsNullOrWhiteSpace(salaUpdateDto.Ubicacion))
            {
                throw new ArgumentException("La ubicación de la sala es obligatoria.");
            }

            var sala = await _salaRepository.GetByIdAsync(id);
            if (sala == null) return null;

            sala.Nombre = salaUpdateDto.Nombre.Trim();
            sala.Capacidad = salaUpdateDto.Capacidad;
            sala.Ubicacion = salaUpdateDto.Ubicacion.Trim();

            _salaRepository.Update(sala);
            await _salaRepository.SaveChangesAsync();

            return _mapper.Map<SalaResponseDto>(sala);
        }

        public async Task<bool> DeleteSalaAsync(int id)
        {
            var sala = await _salaRepository.GetByIdAsync(id);
            if (sala == null) return false;

            _salaRepository.Delete(sala);
            await _salaRepository.SaveChangesAsync();
            return true;
        }
    }
}