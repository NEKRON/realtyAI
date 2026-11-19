package infrastructure

import (
	"context"
	"testing"
)

func TestCheckPhotoSafety_SuspiciousKeywords(t *testing.T) {
	client := NewOpenAIClient()

	unsafePhotos := []string{
		"data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD_porn_sample",
		"data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA_nude_photo",
		"data:image/jpeg;base64,xxx_explicit_test",
	}

	for _, photo := range unsafePhotos {
		safe, violation, msg, err := client.CheckPhotoSafety(context.Background(), photo)
		if err != nil {
			t.Fatalf("unexpected error: %v", err)
		}
		if safe {
			t.Errorf("expected photo with '%s' to be flagged as unsafe, but got safe=true", photo)
		}
		if violation == "" {
			t.Errorf("expected violation category for unsafe photo, got empty")
		}
		if msg == "" {
			t.Errorf("expected descriptive message for unsafe photo, got empty")
		}
	}
}
