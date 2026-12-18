import {
  MISSING_BACKEND_CONFIG_MESSAGE,
  supabase,
} from '../lib/supabaseClient';
import type { AuthResult, MemberProfile, ProfileUpdatePayload } from '../types/auth';

export const profileService = {
  async updateMemberProfile(
    currentUser: MemberProfile,
    payload: ProfileUpdatePayload
  ): Promise<{ result: AuthResult; updated?: MemberProfile }> {
    if (!supabase) {
      return {
        result: { ok: false, error: MISSING_BACKEND_CONFIG_MESSAGE },
      };
    }

    let nextAvatarUrl = payload.avatarRemoved ? '' : currentUser.avatarUrl;

    if (payload.avatarFile) {
      const ext = payload.avatarFile.name.split('.').pop()?.toLowerCase() || 'jpg';
      const filePath = `${currentUser.id}/avatar-${Date.now()}.${ext}`;
      const { error: uploadError } = await supabase.storage
        .from('avatars')
        .upload(filePath, payload.avatarFile, { upsert: true });

      if (uploadError) {
        return {
          result: {
            ok: false,
            error: `Profile photo upload failed: ${uploadError.message}`,
          },
        };
      }

      const { data: publicUrlData } = supabase.storage
        .from('avatars')
        .getPublicUrl(filePath);
      nextAvatarUrl = publicUrlData.publicUrl;
    }

    // Explicitly omit 'role' and 'email' so members can never alter their account role or permissions.
    const { data, error } = await supabase
      .from('member_profiles')
      .update({
        full_name: payload.fullName.trim(),
        phone: payload.phone.trim(),
        student_id: payload.studentId.trim(),
        institution: (payload.institution ?? currentUser.institution ?? '').trim(),
        department: payload.department.trim(),
        degree_course: (payload.degreeCourse ?? currentUser.degreeCourse ?? '').trim(),
        academic_year: payload.academicYear.trim(),
        graduation_year: (payload.graduationYear ?? currentUser.graduationYear ?? '').trim(),
        section: payload.section.trim(),
        date_of_birth: (payload.dateOfBirth ?? currentUser.dateOfBirth ?? '').trim(),
        location: (payload.location ?? currentUser.location ?? '').trim(),
        career_interests: (payload.careerInterests ?? currentUser.careerInterests ?? '').trim(),
        areas_of_interest: (payload.areasOfInterest ?? currentUser.areasOfInterest ?? '').trim(),
        linkedin_url: payload.linkedInUrl.trim(),
        github_url: (payload.githubUrl ?? currentUser.githubUrl ?? '').trim(),
        portfolio_url: (payload.portfolioUrl ?? currentUser.portfolioUrl ?? '').trim(),
        bio: payload.bio.trim(),
        avatar_url: nextAvatarUrl,
      })
      .eq('id', currentUser.id)
      .select(
        'id, email, full_name, phone, student_id, institution, department, degree_course, academic_year, graduation_year, section, date_of_birth, location, career_interests, areas_of_interest, linkedin_url, github_url, portfolio_url, bio, avatar_url, role'
      )
      .single();

    if (error) {
      return {
        result: { ok: false, error: error.message },
      };
    }

    const updated: MemberProfile = {
      ...currentUser,
      fullName: String(data.full_name ?? payload.fullName.trim()),
      phone: String(data.phone ?? payload.phone.trim()),
      studentId: String(data.student_id ?? payload.studentId.trim()),
      institution: String(data.institution ?? ''),
      department: String(data.department ?? payload.department.trim()),
      degreeCourse: String(data.degree_course ?? ''),
      academicYear: String(data.academic_year ?? payload.academicYear.trim()),
      graduationYear: String(data.graduation_year ?? ''),
      section: String(data.section ?? payload.section.trim()),
      dateOfBirth: String(data.date_of_birth ?? ''),
      location: String(data.location ?? ''),
      careerInterests: String(data.career_interests ?? ''),
      areasOfInterest: String(data.areas_of_interest ?? ''),
      linkedInUrl: String(data.linkedin_url ?? payload.linkedInUrl.trim()),
      githubUrl: String(data.github_url ?? ''),
      portfolioUrl: String(data.portfolio_url ?? ''),
      bio: String(data.bio ?? payload.bio.trim()),
      avatarUrl: String(data.avatar_url ?? nextAvatarUrl),
    };

    return {
      result: { ok: true, message: 'Profile updated successfully.' },
      updated,
    };
  },
};
