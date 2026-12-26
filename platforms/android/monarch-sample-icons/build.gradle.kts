// Sample and test icons for Monarch for Android: the Material icons (Apache-2.0) that examples, previews,
// tests and the sample app draw. Never a dependency of monarch-compose and never published: the library
// bundles no icons (policy in the visual spec, icons.md).
plugins {
    id("monarch.android.library")
}

android {
    namespace = "dev.monarchui.sampleicons"
}

// The shared library convention adds the Maven Central tasks to every library module. This one is never
// published (0.14.6 failed Central validation when it was uploaded without POM metadata), so they are off.
tasks.matching { it.name.contains("MavenCentral") }.configureEach { enabled = false }

dependencies {
    api(platform(libs.compose.bom))
    api(libs.compose.ui)
    api(libs.compose.material.icons.extended)

    constraints {
        // Debug only, as in monarch-compose: lint cannot load the checks that lifecycle-runtime 2.9.4 ships.
        debugImplementation(libs.androidx.lifecycle.runtime) {
            because("lifecycle-runtime 2.9.4, pulled in by Compose, ships lint checks that AGP 9.5 cannot load")
        }
    }
}
