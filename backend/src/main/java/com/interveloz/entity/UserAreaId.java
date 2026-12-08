package com.interveloz.entity;

import java.io.Serializable;
import java.util.Objects;
import java.util.UUID;

public class UserAreaId implements Serializable {

    private UUID userId;
    private UUID areaId;

    public UserAreaId() {}

    public UserAreaId(UUID userId, UUID areaId) {
        this.userId = userId;
        this.areaId = areaId;
    }

    public UUID getUserId() {
        return userId;
    }

    public void setUserId(UUID userId) {
        this.userId = userId;
    }

    public UUID getAreaId() {
        return areaId;
    }

    public void setAreaId(UUID areaId) {
        this.areaId = areaId;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        UserAreaId that = (UserAreaId) o;
        return Objects.equals(userId, that.userId) && Objects.equals(areaId, that.areaId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(userId, areaId);
    }
}