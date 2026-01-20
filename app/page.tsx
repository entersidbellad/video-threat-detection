import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Shield, Upload, Eye, Zap, Lock, Brain } from "lucide-react";

const FEATURES = [
  {
    icon: Brain,
    title: "AI-Powered Analysis",
    description: "Advanced GPT-4 Vision technology for accurate threat detection and object recognition."
  },
  {
    icon: Eye,
    title: "Real-time Monitoring",
    description: "Live camera surveillance with instant analysis and threat assessment."
  },
  {
    icon: Shield,
    title: "Comprehensive Security",
    description: "Multi-layered security protocols with encrypted data processing and transmission."
  },
  {
    icon: Zap,
    title: "Fast Processing",
    description: "Rapid analysis with optimized performance for real-time threat detection."
  },
  {
    icon: Lock,
    title: "Privacy First",
    description: "Local processing ensures your data stays secure and private."
  },
  {
    icon: Upload,
    title: "Easy Upload",
    description: "Simple drag-and-drop interface for video files with instant feedback."
  }
];

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900 dark:to-slate-800">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm dark:bg-slate-900/80">
        <div className="mx-auto max-w-7xl px-6 py-4 lg:px-8">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-600">
                <Shield className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                  Video Threat Detection
                </h1>
                <p className="text-sm text-slate-600 dark:text-slate-400">
                  AI-Powered Security Analysis
                </p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Link href="/upload">
                <Button variant="outline" size="sm">
                  <Upload className="mr-2 h-4 w-4" />
                  Upload Video
                </Button>
              </Link>
              <Link href="/monitor">
                <Button size="sm">
                  <Eye className="mr-2 h-4 w-4" />
                  Live Monitor
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative py-20 sm:py-24 lg:py-32">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-4xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-6xl">
              Advanced Video
              <span className="text-blue-600"> Threat Detection</span>
            </h1>
            <p className="mt-6 text-lg leading-8 text-slate-600 dark:text-slate-400">
              Harness the power of GPT-4 Vision for comprehensive video analysis.
              Detect threats, identify objects, and monitor activities with AI precision.
            </p>
            <div className="mt-10 flex items-center justify-center gap-x-6">
              <Link href="/upload">
                <Button size="lg" className="px-8">
                  <Upload className="mr-2 h-5 w-5" />
                  Analyze Video
                </Button>
              </Link>
              <Link href="/monitor">
                <Button variant="outline" size="lg" className="px-8">
                  <Eye className="mr-2 h-5 w-5" />
                  Live Monitoring
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-4xl">
              Powerful Features
            </h2>
            <p className="mt-4 text-lg text-slate-600 dark:text-slate-400">
              Everything you need for comprehensive video security analysis
            </p>
          </div>
          <div className="mx-auto mt-16 max-w-2xl sm:mt-20 lg:mt-24 lg:max-w-none">
            <div className="grid max-w-xl grid-cols-1 gap-x-8 gap-y-16 lg:max-w-none lg:grid-cols-3">
              {FEATURES.map((feature, index) => (
                <Card key={index} className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700">
                  <CardHeader>
                    <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-blue-600">
                      <feature.icon className="h-6 w-6 text-white" />
                    </div>
                    <CardTitle className="text-slate-900 dark:text-white">
                      {feature.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <CardDescription className="text-slate-600 dark:text-slate-400">
                      {feature.description}
                    </CardDescription>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-blue-600 py-16 sm:py-20 lg:py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Ready to Secure Your Videos?
            </h2>
            <p className="mt-4 text-lg text-blue-100">
              Start analyzing your video content with AI-powered threat detection today.
            </p>
            <div className="mt-8 flex items-center justify-center gap-x-6">
              <Link href="/upload">
                <Button size="lg" variant="secondary" className="px-8">
                  <Upload className="mr-2 h-5 w-5" />
                  Get Started
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-slate-900 py-12">
        <div className="mx-auto max-w-7xl px-6 lg:px-8">
          <div className="flex items-center justify-center">
            <div className="flex items-center gap-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600">
                <Shield className="h-5 w-5 text-white" />
              </div>
              <span className="text-sm text-slate-400">
                Video Threat Detection System - Powered by OpenAI GPT-4 Vision
              </span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
