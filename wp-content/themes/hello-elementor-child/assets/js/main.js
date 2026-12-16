(function () {
	'use strict';

	var header = document.querySelector( '.sc-header' );
	if ( header ) {
		var onScroll = function () {
			header.classList.toggle( 'is-scrolled', window.scrollY > 8 );
		};
		onScroll();
		window.addEventListener( 'scroll', onScroll, { passive: true } );
	}

	// Fade the floating WhatsApp button out while actively scrolling, not
	// just while the mobile nav is open — a fixed corner button will end
	// up sitting on top of *something* at some scroll position on every
	// page eventually (a CTA button, a WhatsApp contact tile, body copy).
	// Shrinking it only during the scroll gesture itself, then restoring
	// it ~180ms after scrolling stops, removes the collision everywhere
	// at once instead of chasing each overlap one page at a time.
	var waFloat = document.querySelector( '.sc-wa-float' );
	if ( waFloat ) {
		var waScrollTimer = null;
		window.addEventListener(
			'scroll',
			function () {
				waFloat.classList.add( 'is-scrolling' );
				clearTimeout( waScrollTimer );
				waScrollTimer = setTimeout( function () {
					waFloat.classList.remove( 'is-scrolling' );
				}, 180 );
			},
			{ passive: true }
		);
	}

	// Elementor's editor renders its live canvas inside an iframe whose own
	// src URL always carries an `elementor-preview=<id>` query arg (that's
	// how core/base/document.php's get_preview_url() builds it — confirmed
	// in the plugin source, not guessed) — true for both the editor's main
	// canvas and the standalone "Preview" mode. A `elementor-editor-active`
	// body class also exists, but only on the *outer* admin wrapper page,
	// never on this iframe's own document, so checking it here (inside the
	// iframe, where this script actually runs) never matched — that was the
	// first attempt at this fix and it didn't work for exactly that reason.
	// Detecting via the URL instead is reliable regardless of which
	// document the class ends up on.
	var inElementorEditor = /[?&]elementor-preview=/.test( window.location.search );

	if ( inElementorEditor ) {
		// Elementor's editor doesn't render the canvas once and stay still —
		// it keeps swapping/re-rendering widget markup via its own JS as the
		// user edits (and even right after the initial load, for elements
		// not yet built at the moment this script first ran). A one-time
		// querySelectorAll() + forEach() here only catches whatever .sc-reveal
		// elements exist at that single instant; anything Elementor
		// adds/replaces afterward comes in as a fresh element still missing
		// is-visible, and nothing ever revisits it. A MutationObserver that
		// keeps watching the whole document handles every element Elementor
		// (re)builds, not just the first batch.
		var revealNow = function ( root ) {
			if ( root.classList && root.classList.contains( 'sc-reveal' ) ) {
				root.classList.add( 'is-visible' );
			}
			if ( root.querySelectorAll ) {
				root.querySelectorAll( '.sc-reveal:not(.is-visible)' ).forEach( function ( el ) {
					el.classList.add( 'is-visible' );
				} );
			}
		};
		revealNow( document.body );
		new MutationObserver( function ( mutations ) {
			mutations.forEach( function ( mutation ) {
				mutation.addedNodes.forEach( function ( node ) {
					if ( node.nodeType === 1 ) {
						revealNow( node );
					}
				} );
			} );
		} ).observe( document.body, { childList: true, subtree: true } );
		return;
	}

	var revealTargets = document.querySelectorAll( '.sc-reveal' );
	if ( revealTargets.length && 'IntersectionObserver' in window ) {
		var observer = new IntersectionObserver(
			function ( entries ) {
				entries.forEach( function ( entry ) {
					if ( entry.isIntersecting ) {
						entry.target.classList.add( 'is-visible' );
						observer.unobserve( entry.target );
					}
				} );
			},
			{ threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
		);
		revealTargets.forEach( function ( el ) {
			observer.observe( el );
		} );
	} else {
		revealTargets.forEach( function ( el ) {
			el.classList.add( 'is-visible' );
		} );
	}
})();

(function () {
	'use strict';

	var root = document.querySelector( '[data-blog-filter]' );
	if ( ! root ) {
		return;
	}

	var search = root.querySelector( '[data-blog-search]' );
	var catSelect = root.querySelector( '[data-cat-select]' );
	var empty = root.querySelector( '.sc-blog-empty' );
	var cards = Array.prototype.slice.call( document.querySelectorAll( '.sc-blog-grid .sc-blog-card' ) );
	var activeCat = '';

	var normalize = function ( text ) {
		return text.normalize( 'NFD' ).replace( /[̀-ͯ]/g, '' ).toLowerCase().trim();
	};

	var cardCategory = function ( card ) {
		var el = card.querySelector( '.sc-blog-card-category' );
		return el ? el.textContent.trim() : '';
	};

	var apply = function () {
		var term = normalize( search ? search.value : '' );
		var visible = 0;

		cards.forEach( function ( card ) {
			var matchCat = ! activeCat || cardCategory( card ) === activeCat;
			var matchText = ! term || normalize( card.textContent ).indexOf( term ) !== -1;
			var show = matchCat && matchText;
			card.style.display = show ? '' : 'none';
			if ( show ) {
				visible++;
			}
		} );

		if ( empty ) {
			empty.hidden = visible > 0;
		}
	};

	if ( catSelect ) {
		catSelect.addEventListener( 'change', function () {
			activeCat = catSelect.value;
			apply();
		} );
	}

	if ( search ) {
		search.addEventListener( 'input', apply );
	}
})();

(function () {
	'use strict';

	var roots = document.querySelectorAll( '[data-mvv-tabs]' );
	roots.forEach( function ( root ) {
		var tabs = Array.prototype.slice.call( root.querySelectorAll( '[data-mvv-tab]' ) );
		var panels = Array.prototype.slice.call( root.querySelectorAll( '[data-mvv-panel]' ) );

		tabs.forEach( function ( tab ) {
			tab.addEventListener( 'click', function () {
				var id = tab.getAttribute( 'data-mvv-tab' );

				tabs.forEach( function ( t ) {
					var isActive = t === tab;
					t.classList.toggle( 'is-active', isActive );
					t.setAttribute( 'aria-selected', isActive ? 'true' : 'false' );
				} );
				panels.forEach( function ( p ) {
					p.classList.toggle( 'is-active', p.getAttribute( 'data-mvv-panel' ) === id );
				} );
			} );
		} );
	} );
})();

(function () {
	'use strict';

	// Matched by position, not a shared id/data attribute — tab button N
	// always toggles panel N, same approach the carousel dots below use.
	var roots = document.querySelectorAll( '.sc-steps-tabs' );
	roots.forEach( function ( root ) {
		var tabs = Array.prototype.slice.call( root.querySelectorAll( '.sc-steps-tab' ) );
		var panels = Array.prototype.slice.call( root.querySelectorAll( '.sc-steps-panel' ) );

		tabs.forEach( function ( tab, i ) {
			tab.addEventListener( 'click', function () {
				tabs.forEach( function ( t, j ) {
					t.classList.toggle( 'is-active', j === i );
					t.setAttribute( 'aria-selected', j === i ? 'true' : 'false' );
				} );
				panels.forEach( function ( p, j ) {
					p.classList.toggle( 'is-active', j === i );
				} );
				// A panel hidden via display:none never intersects the
				// viewport, so its own .sc-reveal step items (added by
				// numbered_item()) never get the scroll-triggered
				// is-visible class from the observer above — by the time
				// someone clicks a tab the section is already on screen,
				// so reveal its items immediately instead of leaving them
				// stuck invisible the first time this panel is shown.
				var shown = panels[ i ];
				if ( shown ) {
					shown.querySelectorAll( '.sc-reveal:not(.is-visible)' ).forEach( function ( el ) {
						el.classList.add( 'is-visible' );
					} );
				}
			} );
		} );
	} );
})();

(function () {
	'use strict';

	// Generic for any carousel, not just the segment one this started as —
	// the viewport is read from the track's own parent instead of a
	// segment-specific class name, since a second carousel (testimonials)
	// now reuses this same handler with its own class names.
	var roots = document.querySelectorAll( '[data-sc-carousel]' );
	roots.forEach( function ( root ) {
		var track = root.querySelector( '[data-sc-carousel-track]' );
		var viewport = track.parentElement;
		var slides = Array.prototype.slice.call( track.children );
		var prevBtn = root.querySelector( '[data-sc-carousel-prev]' );
		var nextBtn = root.querySelector( '[data-sc-carousel-next]' );
		var dots = Array.prototype.slice.call( root.querySelectorAll( '[data-sc-carousel-dot]' ) );
		// How many cards one arrow click advances — segmentos_carousel()
		// leaves this unset (steps one card at a time, the original
		// behaviour). testimonials_carousel() sets
		// data-sc-carousel-step="auto" to page by a full view instead:
		// computed from how many slides actually fit the viewport right
		// now, not a hardcoded 3, since that number is only true at the
		// desktop width the 3-per-view CSS targets — at the 2-per-view and
		// 1-per-view breakpoints a fixed "3" would jump past 1-2 cards
		// nobody saw.
		var stepAttr = root.getAttribute( 'data-sc-carousel-step' );

		// Wraps at either end instead of stopping dead, so the arrows stay
		// usable (and enabled) all the way around rather than needing a
		// disabled state once there's nothing left to scroll toward.
		var scrollByOne = function ( dir ) {
			var gap = parseFloat( getComputedStyle( track ).gap ) || 0;
			var slideWidth = slides[ 0 ].getBoundingClientRect().width;
			var step = 1;
			if ( 'auto' === stepAttr ) {
				step = Math.max( 1, Math.round( viewport.clientWidth / ( slideWidth + gap ) ) );
			} else if ( stepAttr ) {
				step = parseInt( stepAttr, 10 ) || 1;
			}
			var amount = ( slideWidth + gap ) * step;
			var maxScroll = viewport.scrollWidth - viewport.clientWidth;
			var pos = viewport.scrollLeft;

			if ( dir > 0 && pos >= maxScroll - 1 ) {
				viewport.scrollTo( { left: 0, behavior: 'smooth' } );
				return;
			}
			if ( dir < 0 && pos <= 1 ) {
				viewport.scrollTo( { left: maxScroll, behavior: 'smooth' } );
				return;
			}
			viewport.scrollBy( { left: dir * amount, behavior: 'smooth' } );
		};

		if ( prevBtn ) {
			prevBtn.addEventListener( 'click', function () {
				scrollByOne( -1 );
			} );
		}
		if ( nextBtn ) {
			nextBtn.addEventListener( 'click', function () {
				scrollByOne( 1 );
			} );
		}

		// A dot's target slide is its own position by default (segmentos_
		// carousel()'s one-dot-per-slide dots) — testimonials_carousel()
		// instead gives each dot a data-sc-carousel-dot-slide (one dot per
		// PAGE of several slides), so this reads that when present rather
		// than assuming dots.length === slides.length.
		var dotSlideIndex = function ( dot, i ) {
			var attr = dot.getAttribute( 'data-sc-carousel-dot-slide' );
			return null !== attr ? parseInt( attr, 10 ) : i;
		};

		dots.forEach( function ( dot, i ) {
			dot.addEventListener( 'click', function () {
				slides[ dotSlideIndex( dot, i ) ].scrollIntoView( { behavior: 'smooth', inline: 'start', block: 'nearest' } );
			} );
		} );

		// Scroll position, not IntersectionObserver — several slides sit
		// above the 0.6 visibility threshold at once on wide viewports, so
		// entries fire for all of them on load/scroll in observe() order
		// rather than scroll order, leaving an arbitrary (not the first)
		// dot active instead of tracking the slide nearest the left edge.
		if ( slides.length && dots.length ) {
			var updateActiveDot = function () {
				var pos = viewport.scrollLeft;
				var closestSlide = 0;
				var closestDist = Infinity;
				slides.forEach( function ( slide, i ) {
					var dist = Math.abs( slide.offsetLeft - pos );
					if ( dist < closestDist ) {
						closestDist = dist;
						closestSlide = i;
					}
				} );
				// Picks the dot whose own target slide is nearest the
				// slide closest to view — exact match when dots map 1:1 to
				// slides, nearest page when a dot represents a group.
				var activeDot = 0;
				var bestDist = Infinity;
				dots.forEach( function ( dot, i ) {
					var dist = Math.abs( dotSlideIndex( dot, i ) - closestSlide );
					if ( dist < bestDist ) {
						bestDist = dist;
						activeDot = i;
					}
				} );
				dots.forEach( function ( d, i ) {
					d.classList.toggle( 'is-active', i === activeDot );
				} );
			};
			var scrollTimer;
			viewport.addEventListener( 'scroll', function () {
				clearTimeout( scrollTimer );
				scrollTimer = setTimeout( updateActiveDot, 100 );
			}, { passive: true } );
			updateActiveDot();
		}
	} );
})();
