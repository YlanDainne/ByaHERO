package edu.cit.byahero.dto;

import org.springframework.data.domain.Page;

import java.util.List;

public record PagedResponse<T>(
        List<T> content,
        int page,
        int size,
        long totalElements,
        int totalPages,
        boolean last
) {
    public static <T> PagedResponse<T> fromPage(Page<T> springPage) {
        return new PagedResponse<>(
                springPage.getContent(),
                springPage.getNumber(),
                springPage.getSize(),
                springPage.getTotalElements(),
                springPage.getTotalPages(),
                springPage.isLast()
        );
    }

    public static <T> PagedResponse<T> ofList(List<T> allItems, int page, int size) {
        int safeSize = Math.max(1, Math.min(size, 50));
        int safePage = Math.max(0, page);
        int fromIndex = Math.min(safePage * safeSize, allItems.size());
        int toIndex = Math.min(fromIndex + safeSize, allItems.size());
        List<T> slice = allItems.subList(fromIndex, toIndex);
        int totalPages = (int) Math.ceil((double) allItems.size() / safeSize);
        boolean isLast = safePage + 1 >= totalPages || allItems.isEmpty();
        return new PagedResponse<>(slice, safePage, safeSize, allItems.size(), totalPages, isLast);
    }
}
