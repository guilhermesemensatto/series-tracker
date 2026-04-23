using Application.Profiles.DTOs;
using AutoMapper;
using Domain;

namespace Application.Core;

public class MappingProfiles : Profile
{
    public MappingProfiles()
    {
        CreateMap<User, UserProfile>();
        CreateMap<EditProfileDto, User>();
    }
}
