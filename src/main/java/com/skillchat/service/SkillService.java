package com.skillchat.service;

import com.skillchat.dto.SkillRequest;
import com.skillchat.dto.SkillResponse;
import com.skillchat.entity.Skill;
import com.skillchat.exception.ResourceNotFoundException;
import com.skillchat.repository.ISkillRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class SkillService {

    private final ISkillRepository skillRepository;

    public SkillService(ISkillRepository skillRepository) {
        this.skillRepository = skillRepository;
    }

    @Transactional(readOnly = true)
    public List<SkillResponse> findAll() {
        return skillRepository.findAll().stream()
                .map(SkillResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public SkillResponse findById(Long id) {
        return SkillResponse.from(getSkillOrThrow(id));
    }

    @Transactional
    public SkillResponse create(SkillRequest request) {
        Skill skill = new Skill(request.name(), request.systemInstruction());
        return SkillResponse.from(skillRepository.save(skill));
    }

    @Transactional
    public SkillResponse update(Long id, SkillRequest request) {
        Skill skill = getSkillOrThrow(id);
        skill.setName(request.name());
        skill.setSystemInstruction(request.systemInstruction());
        return SkillResponse.from(skillRepository.save(skill));
    }

    @Transactional
    public void delete(Long id) {
        skillRepository.delete(getSkillOrThrow(id));
    }

    private Skill getSkillOrThrow(Long id) {
        return skillRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Skill no encontrada con id: " + id));
    }
}