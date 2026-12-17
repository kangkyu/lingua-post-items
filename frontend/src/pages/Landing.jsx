import React from 'react';
import { Link } from 'react-router-dom';
import { Shuffle } from 'lucide-react';

/** One sentence going round the loop once, set the way the app shows it. */
const WorkedExample = () => (
  <figure className="bg-white border border-slate-200 rounded-lg px-6 sm:px-8 py-2">
    <blockquote className="py-6 border-b border-slate-200">
      <p className="font-reader text-xl leading-relaxed text-slate-900">
        The mass of men lead lives of quiet desperation.
      </p>
      <p className="mt-2 text-sm text-slate-500">Walden (en)</p>
    </blockquote>

    <div className="py-6">
      <p className="text-sm text-slate-500 mb-2">First version</p>
      <p lang="ko" className="font-reader text-xl leading-[1.9] text-slate-600 break-keep">
        많은 사람들이 <mark className="bg-amber-100 text-slate-900 px-1 rounded-sm">조용히 절망하며</mark> 살아간다.
      </p>
      <div className="mt-4 ml-4 pl-4 border-l-2 border-amber-300">
        <p className="text-sm text-slate-500 mb-1">A nitpick</p>
        <p className="text-slate-700">
          This makes despair something they do along the way. In the original, it is the life itself.
        </p>
      </div>
    </div>

    <div className="py-6 border-t border-slate-200">
      <p className="text-sm text-slate-500 mb-2">Second version</p>
      <p lang="ko" className="font-reader text-xl leading-[1.9] text-slate-900 break-keep">
        사람들 대부분은 조용한 절망의 삶을 산다.
      </p>
    </div>
    <figcaption className="sr-only">
      An example: a sentence from Walden translated into Korean, critiqued, then translated again.
    </figcaption>
  </figure>
);

const Landing = () => (
  <div className="max-w-6xl mx-auto py-4 lg:py-12">
    <div className="grid lg:grid-cols-2 gap-12 lg:gap-16 items-center">
      <div>
        <h1 className="font-reader text-4xl sm:text-5xl leading-tight text-slate-900">
          Translate it.<br />
          Nitpick it.<br />
          Make it better.
        </h1>
        <p className="mt-6 text-lg leading-relaxed text-slate-600 max-w-md">
          Bring a sentence you love and put it into another language. Other readers tell you
          which words are not quite right, and you try again.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
          <Link
            to="/nitpick"
            className="inline-flex items-center gap-2 h-12 px-6 rounded-md bg-teal-700 hover:bg-teal-800 text-white font-medium"
          >
            <Shuffle className="w-4 h-4" />
            Nitpick a random one
          </Link>
          <Link to="/translations" className="text-teal-700 font-medium hover:underline">
            Browse translations
          </Link>
        </div>
      </div>
      <WorkedExample />
    </div>
  </div>
);

export default Landing;
